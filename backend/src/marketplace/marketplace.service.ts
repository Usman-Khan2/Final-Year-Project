import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { EnquiryStatus, ListingStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service.js';
import {
  AgreementInputDto,
  ChargeInputDto,
  ContractorInputDto,
  ContractorSearchDto,
  HostelInputDto,
  HostelRoomInputDto,
  HostelSearchDto,
  PaymentInputDto,
  PlaceDto,
  PropertyInputDto,
  PropertySearchDto,
} from './marketplace.dto.js';

export type Actor = { id: string; role: string };

@Injectable()
export class MarketplaceService implements OnModuleInit {
  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    for (const name of ['Construction', 'Renovation', 'Architecture', 'Plumbing', 'Electrical', 'Painting', 'Interior Design', 'Landscaping']) {
      await this.prisma.serviceCategory.upsert({ where: { name }, update: {}, create: { name } });
    }
    for (const name of ['Furnished', 'Wi-Fi', 'Air Conditioning', 'Heating', 'Parking', 'Laundry', 'Attached Bathroom', 'Kitchen', 'Security', 'Meals']) {
      await this.prisma.amenity.upsert({ where: { name }, update: {}, create: { name } });
    }
  }

  async properties(filters: PropertySearchDto, actor: Actor) {
    const names = this.names(filters.amenities);
    const rows = await this.prisma.propertyListing.findMany({
      where: {
        OR: actor.role === 'LANDLORD' ? [{ status: ListingStatus.ACTIVE }, { ownerId: actor.id }] : [{ status: ListingStatus.ACTIVE }],
        propertyType: filters.propertyType,
        monthlyRent: { gte: this.decimal(filters.minRent), lte: this.decimal(filters.maxRent) },
        location: {
          city: filters.city ? { contains: filters.city, mode: 'insensitive' } : undefined,
          area: filters.area ? { contains: filters.area, mode: 'insensitive' } : undefined,
        },
        AND: names.map((name) => ({ amenities: { some: { amenity: { name: { equals: name, mode: 'insensitive' } } } } })),
      },
      include: { location: true, images: { orderBy: { displayOrder: 'asc' } }, amenities: { include: { amenity: true } }, owner: { include: { profile: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return rows.map((row) => this.propertyView(row));
  }

  async property(id: string) {
    const row = await this.prisma.propertyListing.findFirst({
      where: { id, status: ListingStatus.ACTIVE },
      include: { location: true, images: { orderBy: { displayOrder: 'asc' } }, amenities: { include: { amenity: true } }, owner: { include: { profile: true } } },
    });
    if (!row) throw new NotFoundException('Property listing was not found');
    return this.propertyView(row);
  }

  async createProperty(actor: Actor, input: PropertyInputDto) {
    this.requireRole(actor, 'LANDLORD');
    const locationId = await this.location(input.location);
    const amenities = await this.amenities(input.amenities);
    const row = await this.prisma.propertyListing.create({
      data: {
        ownerId: actor.id,
        locationId,
        title: input.title.trim(),
        description: input.description.trim(),
        propertyType: input.propertyType,
        monthlyRent: this.money(input.monthlyRent, false),
        bedrooms: input.bedrooms,
        bathrooms: input.bathrooms,
        areaSquareFeet: input.areaSquareFeet,
        status: ListingStatus.ACTIVE,
        images: { create: input.images.map((url, displayOrder) => ({ ...this.imageData(url), displayOrder, altText: `Photo ${displayOrder + 1} of ${input.title}` })) },
        amenities: { create: amenities.map((amenityId) => ({ amenityId })) },
      },
    });
    return this.property(row.id);
  }

  async updateProperty(actor: Actor, id: string, input: PropertyInputDto) {
    const current = await this.prisma.propertyListing.findUnique({ where: { id } });
    this.assertOwner(actor, current?.ownerId, 'LANDLORD');
    const locationId = await this.location(input.location);
    const amenities = await this.amenities(input.amenities);
    await this.prisma.$transaction([
      this.prisma.propertyImage.deleteMany({ where: { listingId: id } }),
      this.prisma.propertyAmenity.deleteMany({ where: { listingId: id } }),
      this.prisma.propertyListing.update({
        where: { id },
        data: {
          locationId, title: input.title.trim(), description: input.description.trim(), propertyType: input.propertyType,
          monthlyRent: this.money(input.monthlyRent, false), bedrooms: input.bedrooms, bathrooms: input.bathrooms, areaSquareFeet: input.areaSquareFeet,
          images: { create: input.images.map((url, displayOrder) => ({ ...this.imageData(url), displayOrder, altText: `Photo ${displayOrder + 1} of ${input.title}` })) },
          amenities: { create: amenities.map((amenityId) => ({ amenityId })) },
        },
      }),
    ]);
    return { success: true };
  }

  async setPropertyStatus(actor: Actor, id: string, active: boolean) {
    const row = await this.prisma.propertyListing.findUnique({ where: { id } });
    this.assertOwner(actor, row?.ownerId, 'LANDLORD');
    await this.prisma.propertyListing.update({ where: { id }, data: { status: active ? ListingStatus.ACTIVE : ListingStatus.ARCHIVED } });
    return { success: true, status: active ? ListingStatus.ACTIVE : ListingStatus.ARCHIVED };
  }

  async createPropertyEnquiry(actor: Actor, id: string, message: string) {
    const listing = await this.prisma.propertyListing.findFirst({ where: { id, status: ListingStatus.ACTIVE } });
    if (!listing) throw new NotFoundException('Property listing was not found');
    if (listing.ownerId === actor.id) throw new BadRequestException('You cannot enquire about your own listing');
    return this.createEnquiry(actor, listing.ownerId, { propertyListingId: id }, 'Property enquiry', message);
  }

  async hostels(filters: HostelSearchDto) {
    const names = this.names(filters.amenities);
    const rows = await this.prisma.hostel.findMany({
      where: {
        status: ListingStatus.ACTIVE,
        location: filters.city ? { city: { contains: filters.city, mode: 'insensitive' } } : undefined,
        rooms: { some: {
          monthlyPrice: { gte: this.decimal(filters.minPrice), lte: this.decimal(filters.maxPrice) },
          beds: filters.availableOnly ? { some: { isAvailable: true } } : undefined,
          AND: names.map((name) => ({ amenities: { some: { amenity: { name: { equals: name, mode: 'insensitive' } } } } })),
        } },
      },
      include: { location: true, images: { orderBy: { displayOrder: 'asc' } }, rooms: { where: { monthlyPrice: { gte: this.decimal(filters.minPrice), lte: this.decimal(filters.maxPrice) }, beds: filters.availableOnly ? { some: { isAvailable: true } } : undefined, AND: names.map((name) => ({ amenities: { some: { amenity: { name: { equals: name, mode: 'insensitive' } } } } })) }, include: { amenities: { include: { amenity: true } }, beds: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return rows;
  }

  async hostel(id: string) {
    const row = await this.prisma.hostel.findFirst({ where: { id, status: ListingStatus.ACTIVE }, include: { location: true, images: { orderBy: { displayOrder: 'asc' } }, rooms: { include: { amenities: { include: { amenity: true } }, beds: true } } } });
    if (!row) throw new NotFoundException('Hostel was not found');
    return row;
  }

  async createHostel(actor: Actor, input: HostelInputDto) {
    this.requireRole(actor, 'HOSTEL_MANAGER');
    if (!input.rooms?.length) throw new BadRequestException('Add at least one room and its bed details');
    const locationId = await this.location(input.location);
    const created = await this.prisma.hostel.create({
      data: {
        managerId: actor.id, locationId, name: input.name.trim(), description: input.description.trim(), genderPolicy: input.genderPolicy.trim(), rules: input.rules.trim(), status: ListingStatus.ACTIVE,
        images: { create: input.images.map((url, displayOrder) => ({ ...this.imageData(url), displayOrder, altText: `${input.name} photo ${displayOrder + 1}` })) },
        rooms: { create: await Promise.all(input.rooms.map((room) => this.roomData(room))) },
      },
    });
    return this.hostel(created.id);
  }

  async updateHostel(actor: Actor, id: string, input: HostelInputDto) {
    const current = await this.prisma.hostel.findUnique({ where: { id } });
    this.assertOwner(actor, current?.managerId, 'HOSTEL_MANAGER');
    const locationId = await this.location(input.location);
    const existingRooms = await this.prisma.hostelRoom.findMany({ where: { hostelId: id }, include: { beds: true } });
    const roomAmenities = await Promise.all((input.rooms ?? []).map((room) => this.amenities(room.amenities)));
    await this.prisma.$transaction(async (tx) => {
      await tx.hostelImage.deleteMany({ where: { hostelId: id } });
      await tx.hostel.update({ where: { id }, data: { locationId, name: input.name.trim(), description: input.description.trim(), genderPolicy: input.genderPolicy.trim(), rules: input.rules.trim(), images: { create: input.images.map((url, displayOrder) => ({ ...this.imageData(url), displayOrder, altText: `${input.name} photo ${displayOrder + 1}` })) } } });
      for (const [index, roomInput] of (input.rooms ?? []).entries()) {
        const room = roomInput.id ? existingRooms.find((existing) => existing.id === roomInput.id) : undefined;
        if (roomInput.id && !room) throw new BadRequestException('A room does not belong to this hostel');
        const amenityIds = roomAmenities[index];
        const labels = roomInput.beds.map((label) => label.trim());
        if (labels.length > roomInput.capacity) throw new BadRequestException('Room bed count cannot exceed its capacity');
        if (new Set(labels).size !== labels.length) throw new BadRequestException('Bed labels must be unique');
        let roomId = room?.id;
        if (roomId) {
          await tx.hostelRoom.update({ where: { id: roomId }, data: { name: roomInput.name.trim(), monthlyPrice: this.money(roomInput.monthlyPrice, false), capacity: roomInput.capacity } });
          await tx.roomAmenity.deleteMany({ where: { roomId } });
          if (amenityIds.length) await tx.roomAmenity.createMany({ data: amenityIds.map((amenityId) => ({ roomId: roomId!, amenityId })) });
          await tx.hostelBed.deleteMany({ where: { roomId, bedLabel: { notIn: labels }, agreements: { none: {} } } });
          await tx.hostelBed.createMany({ data: labels.filter((label) => !room!.beds.some((bed) => bed.bedLabel === label)).map((bedLabel) => ({ roomId: roomId!, bedLabel })), skipDuplicates: true });
        } else {
          const created = await tx.hostelRoom.create({ data: { hostelId: id, name: roomInput.name.trim(), monthlyPrice: this.money(roomInput.monthlyPrice, false), capacity: roomInput.capacity, amenities: { create: amenityIds.map((amenityId) => ({ amenityId })) }, beds: { create: labels.map((bedLabel) => ({ bedLabel })) } } });
          roomId = created.id;
        }
      }
    });
    return { success: true };
  }

  async addHostelRoom(actor: Actor, id: string, room: HostelRoomInputDto) {
    const hostel = await this.prisma.hostel.findUnique({ where: { id } });
    this.assertOwner(actor, hostel?.managerId, 'HOSTEL_MANAGER');
    return this.prisma.hostelRoom.create({ data: { hostelId: id, ...await this.roomData(room) } });
  }

  async updateBedAvailability(actor: Actor, id: string, available: boolean) {
    const bed = await this.prisma.hostelBed.findUnique({ where: { id }, include: { room: { include: { hostel: true } } } });
    this.assertOwner(actor, bed?.room.hostel.managerId, 'HOSTEL_MANAGER');
    return this.prisma.hostelBed.update({ where: { id }, data: { isAvailable: available } });
  }

  async createHostelEnquiry(actor: Actor, id: string, message: string) {
    const hostel = await this.prisma.hostel.findFirst({ where: { id, status: ListingStatus.ACTIVE } });
    if (!hostel) throw new NotFoundException('Hostel was not found');
    if (hostel.managerId === actor.id) throw new BadRequestException('You cannot enquire about your own hostel');
    return this.createEnquiry(actor, hostel.managerId, { hostelId: id }, 'Hostel enquiry', message);
  }

  async tenantAccounts(actor: Actor) {
    this.requireRole(actor, 'LANDLORD');
    return this.prisma.user.findMany({ where: { role: { name: 'TENANT' }, status: 'ACTIVE' }, include: { profile: true }, orderBy: { profile: { displayName: 'asc' } }, take: 200 }).then((users) => users.map((user) => ({ id: user.id, email: user.email, displayName: user.profile?.displayName ?? '' })));
  }

  async agreements(actor: Actor) {
    if (!['LANDLORD', 'TENANT'].includes(actor.role)) throw new ForbiddenException();
    const agreements = await this.prisma.rentalAgreement.findMany({ where: actor.role === 'LANDLORD' ? { landlordId: actor.id } : { tenantId: actor.id }, include: { tenant: { include: { profile: true } }, landlord: { include: { profile: true } }, propertyListing: true, bed: { include: { room: { include: { hostel: true } } } }, charges: { include: { payments: { include: { receipt: true } } }, orderBy: { dueDate: 'desc' } } }, orderBy: { startDate: 'desc' } });
    return agreements.map(({ tenant, landlord, ...agreement }) => ({
      ...agreement,
      tenant: { id: tenant.id, email: tenant.email, profile: tenant.profile ? { displayName: tenant.profile.displayName } : null },
      landlord: { id: landlord.id, email: landlord.email, profile: landlord.profile ? { displayName: landlord.profile.displayName } : null },
    }));
  }

  async createAgreement(actor: Actor, input: AgreementInputDto) {
    this.requireRole(actor, 'LANDLORD');
    if (Boolean(input.propertyListingId) === Boolean(input.bedId)) throw new BadRequestException('Select exactly one property listing or hostel bed');
    const tenant = await this.prisma.user.findUnique({ where: { email: input.tenantEmail.trim().toLowerCase() }, include: { role: true } });
    if (!tenant || tenant.role.name !== 'TENANT' || tenant.status !== 'ACTIVE') throw new BadRequestException('Select an active tenant account');
    if (input.propertyListingId) {
      const property = await this.prisma.propertyListing.findUnique({ where: { id: input.propertyListingId } });
      if (!property || property.ownerId !== actor.id) throw new ForbiddenException('The property must belong to your account');
    }
    if (input.bedId) {
      const bed = await this.prisma.hostelBed.findUnique({ where: { id: input.bedId }, include: { room: { include: { hostel: true } } } });
      if (!bed || bed.room.hostel.managerId !== actor.id) throw new ForbiddenException('The bed must belong to a hostel you manage');
      if (!bed.isAvailable) throw new ConflictException('The selected bed is not available');
    }
    return this.prisma.$transaction(async (tx) => {
      if (input.bedId) {
        const reserved = await tx.hostelBed.updateMany({ where: { id: input.bedId, isAvailable: true }, data: { isAvailable: false } });
        if (reserved.count !== 1) throw new ConflictException('The selected bed is no longer available');
      }
      return tx.rentalAgreement.create({ data: { tenantId: tenant.id, landlordId: actor.id, propertyListingId: input.propertyListingId, bedId: input.bedId, monthlyRent: this.money(input.monthlyRent, false), depositAmount: this.money(input.depositAmount), startDate: new Date(input.startDate), rentDueDay: input.rentDueDay } });
    });
  }

  async createCharge(actor: Actor, input: ChargeInputDto) {
    const agreement = await this.prisma.rentalAgreement.findUnique({ where: { id: input.agreementId } });
    this.assertOwner(actor, agreement?.landlordId, 'LANDLORD');
    const start = new Date(input.periodStart);
    const end = new Date(input.periodEnd);
    if (end < start) throw new BadRequestException('The charge period end must follow its start');
    try {
      return await this.prisma.$transaction(async (tx) => {
        const charge = await tx.rentCharge.create({ data: { agreementId: input.agreementId, periodStart: start, periodEnd: end, amountDue: this.money(input.amountDue, false), dueDate: new Date(input.dueDate) } });
        await tx.notification.create({ data: { userId: agreement!.tenantId, title: 'New rent charge recorded', body: `A rent charge of PKR ${charge.amountDue.toFixed(2)} is due ${charge.dueDate.toISOString().slice(0, 10)}.` } });
        return charge;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('A rent charge already exists for this period');
      throw error;
    }
  }

  async createPayment(actor: Actor, input: PaymentInputDto) {
    this.requireRole(actor, 'LANDLORD');
    const charge = await this.prisma.rentCharge.findUnique({ where: { id: input.chargeId }, include: { agreement: true, payments: true } });
    if (!charge) throw new NotFoundException('Rent charge was not found');
    if (charge.agreement.landlordId !== actor.id) throw new ForbiddenException();
    const amount = this.money(input.amount, false);
    const paid = charge.payments.reduce((total, payment) => total.plus(payment.amount), new Prisma.Decimal(0));
    if (paid.plus(amount).greaterThan(charge.amountDue)) throw new BadRequestException('Recorded payment cannot exceed the remaining charge balance');
    const payment = await this.prisma.$transaction(async (tx) => {
      const created = await tx.rentPayment.create({ data: { chargeId: charge.id, recordedById: actor.id, amount, method: input.method, receivedAt: new Date(input.receivedAt), reference: input.reference?.trim() || null, note: input.note?.trim() || null, receiptCode: `HZ-${randomBytes(9).toString('hex').toUpperCase()}` } });
      await tx.receipt.create({ data: { paymentId: created.id } });
      const balance = paid.plus(amount);
      await tx.rentCharge.update({ where: { id: charge.id }, data: { status: balance.equals(charge.amountDue) ? 'PAID' : 'PARTIALLY_PAID' } });
      await tx.notification.create({ data: { userId: charge.agreement.tenantId, title: 'Rent payment recorded', body: `A rent payment of PKR ${amount.toFixed(2)} was recorded. Receipt ${created.receiptCode} is available in your rent records.` } });
      return created;
    });
    return this.paymentView(payment);
  }

  async contractors(filters: ContractorSearchDto, actor: Actor) {
    const rows = await this.prisma.contractorProfile.findMany({
      where: {
        services: filters.category ? { some: { category: { name: { contains: filters.category, mode: 'insensitive' } } } } : undefined,
        serviceAreas: filters.city ? { some: { location: { city: { contains: filters.city, mode: 'insensitive' } } } } : undefined,
      },
      include: { user: { include: { profile: true } }, services: { include: { category: true } }, serviceAreas: { include: { location: true } }, portfolio: { orderBy: { createdAt: 'desc' } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return rows.map((row) => ({
      id: row.id,
      displayName: row.displayName,
      bio: row.bio,
      yearsActive: row.yearsActive,
      isOwner: row.userId === actor.id,
      services: row.services.map(({ category, description, minimumPrice }) => ({ category: { name: category.name }, description, minimumPrice: minimumPrice?.toFixed(2) ?? null })),
      serviceAreas: row.serviceAreas.map(({ location }) => ({ location })),
      portfolio: row.portfolio.map(({ id, title, description, sourceUrl, createdAt }) => ({ id, title, description, sourceUrl, createdAt })),
    }));
  }

  async contractor(actor: Actor) {
    return this.prisma.contractorProfile.findUnique({ where: { userId: actor.id }, include: { services: { include: { category: true } }, serviceAreas: { include: { location: true } }, portfolio: { orderBy: { createdAt: 'desc' } } } });
  }

  async saveContractor(actor: Actor, input: ContractorInputDto) {
    this.requireRole(actor, 'CONTRACTOR');
    const profile = await this.prisma.contractorProfile.upsert({
      where: { userId: actor.id },
      create: { userId: actor.id, displayName: input.displayName.trim(), bio: input.bio.trim(), yearsActive: input.yearsActive, services: { create: await this.serviceData(input.services) }, portfolio: { create: input.portfolio.map((entry) => ({ title: entry.title.trim(), description: entry.description?.trim(), ...this.imageData(entry.imageUrl) })) } },
      update: { displayName: input.displayName.trim(), bio: input.bio.trim(), yearsActive: input.yearsActive, services: { deleteMany: {}, create: await this.serviceData(input.services) }, portfolio: { deleteMany: {}, create: input.portfolio.map((entry) => ({ title: entry.title.trim(), description: entry.description?.trim(), ...this.imageData(entry.imageUrl) })) } },
    });
    return this.prisma.contractorProfile.findUnique({ where: { id: profile.id }, include: { services: { include: { category: true } }, portfolio: { orderBy: { createdAt: 'desc' } } } });
  }

  async contractorCategories() {
    return this.prisma.serviceCategory.findMany({ orderBy: { name: 'asc' } });
  }

  async createContractorEnquiry(actor: Actor, id: string, message: string) {
    const contractor = await this.prisma.contractorProfile.findUnique({ where: { id } });
    if (!contractor) throw new NotFoundException('Contractor profile was not found');
    if (contractor.userId === actor.id) throw new BadRequestException('You cannot enquire about your own services');
    return this.createEnquiry(actor, contractor.userId, { contractorId: id }, 'Contractor enquiry', message);
  }

  async enquiries(actor: Actor) {
    const enquiries = await this.prisma.enquiry.findMany({ where: { OR: [{ senderId: actor.id }, { recipientId: actor.id }] }, include: { sender: { include: { profile: true } }, recipient: { include: { profile: true } }, propertyListing: true, hostel: true, contractor: true }, orderBy: { createdAt: 'desc' }, take: 200 });
    return enquiries.map(({ sender, recipient, ...enquiry }) => ({
      ...enquiry,
      sender: { profile: sender.profile ? { displayName: sender.profile.displayName } : null },
      recipient: { profile: recipient.profile ? { displayName: recipient.profile.displayName } : null },
    }));
  }

  async respondToEnquiry(actor: Actor, id: string, status: EnquiryStatus) {
    const enquiry = await this.prisma.enquiry.findUnique({ where: { id } });
    if (!enquiry) throw new NotFoundException('Enquiry was not found');
    if (enquiry.recipientId !== actor.id) throw new ForbiddenException();
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.enquiry.update({ where: { id }, data: { status } });
      await tx.notification.create({ data: { userId: enquiry.senderId, title: 'Enquiry status updated', body: `Your ${enquiry.subject.toLowerCase()} is now ${status.toLowerCase()}.` } });
      return updated;
    });
  }

  private async createEnquiry(actor: Actor, recipientId: string, target: { propertyListingId?: string; hostelId?: string; contractorId?: string }, subject: string, message: string) {
    return this.prisma.$transaction(async (tx) => {
      const enquiry = await tx.enquiry.create({ data: { senderId: actor.id, recipientId, ...target, subject, message: message.trim() } });
      await tx.notification.create({ data: { userId: recipientId, title: 'New Homezy enquiry', body: `${subject}: ${message.trim().slice(0, 800)}` } });
      return enquiry;
    });
  }

  private async location(input: PlaceDto) {
    const location = await this.prisma.location.create({ data: { city: input.city.trim(), area: input.area?.trim() || null, addressLine: input.addressLine?.trim() || null } });
    return location.id;
  }

  private async amenities(names: string[]) {
    const ids: string[] = [];
    for (const rawName of names) {
      const name = rawName.trim();
      if (name.length < 2 || name.length > 80) throw new BadRequestException('Amenity names must be between 2 and 80 characters');
      const amenity = await this.prisma.amenity.upsert({ where: { name }, update: {}, create: { name } });
      ids.push(amenity.id);
    }
    if (new Set(ids).size !== ids.length) throw new BadRequestException('Amenities must be unique');
    return ids;
  }

  private async roomData(input: HostelRoomInputDto) {
    const amenityIds = await this.amenities(input.amenities);
    const bedLabels = input.beds.map((label) => label.trim());
    if (bedLabels.some((label) => label.length < 1 || label.length > 40) || new Set(bedLabels).size !== bedLabels.length) throw new BadRequestException('Bed labels must be unique and between 1 and 40 characters');
    if (bedLabels.length > input.capacity) throw new BadRequestException('Room bed count cannot exceed its capacity');
    return { name: input.name.trim(), monthlyPrice: this.money(input.monthlyPrice, false), capacity: input.capacity, amenities: { create: amenityIds.map((amenityId) => ({ amenityId })) }, beds: { create: bedLabels.map((bedLabel) => ({ bedLabel })) } };
  }

  private async serviceData(services: ContractorInputDto['services']) {
    const names = services.map((service) => service.categoryName.trim());
    if (new Set(names.map((name) => name.toLowerCase())).size !== names.length) throw new BadRequestException('Service categories must be unique');
    const data = [];
    for (const service of services) {
      if (service.minimumPrice && this.money(service.minimumPrice).isNegative()) throw new BadRequestException('Service price cannot be negative');
      const category = await this.prisma.serviceCategory.upsert({ where: { name: service.categoryName.trim() }, update: {}, create: { name: service.categoryName.trim() } });
      data.push({ categoryId: category.id, description: service.description.trim(), minimumPrice: service.minimumPrice ? this.money(service.minimumPrice) : null });
    }
    return data;
  }

  private propertyView(row: Prisma.PropertyListingGetPayload<{ include: { location: true; images: true; amenities: { include: { amenity: true } }; owner: { include: { profile: true } } } }>) {
    return { ...row, monthlyRent: row.monthlyRent.toFixed(2), images: row.images.map(({ sourceUrl, altText, displayOrder }) => ({ url: sourceUrl, altText, displayOrder })), amenities: row.amenities.map(({ amenity }) => amenity.name), owner: { id: row.ownerId, displayName: row.owner.profile?.displayName ?? '' } };
  }

  private paymentView(payment: { id: string; amount: Prisma.Decimal; currency: string; method: string; receivedAt: Date; receiptCode: string }) {
    return { ...payment, amount: payment.amount.toFixed(2), receipt: { receiptCode: payment.receiptCode, issuedAt: new Date().toISOString() } };
  }

  private names(value?: string) {
    return value ? [...new Set(value.split(',').map((name) => name.trim()).filter(Boolean))] : [];
  }

  private decimal(value?: string) {
    return value === undefined ? undefined : this.money(value);
  }

  private money(value: string, allowZero = true) {
    const amount = new Prisma.Decimal(value);
    if (!amount.isFinite() || (allowZero ? amount.lessThan(0) : !amount.greaterThan(0))) throw new BadRequestException(allowZero ? 'Amount must be a valid non-negative decimal' : 'Amount must be greater than zero');
    return amount;
  }

  private imageData(value: string) {
    const url = value.trim();
    const uploadMatch = /^\/uploads\/([0-9a-f-]{36}\.(?:jpg|png|webp))$/i.exec(url);
    if (uploadMatch) return { storageKey: uploadMatch[1], sourceUrl: url };
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      throw new BadRequestException('Images must be uploaded to Homezy or use a valid HTTPS image URL');
    }
    if (parsed.protocol !== 'https:') throw new BadRequestException('External image URLs must use HTTPS');
    return { storageKey: `external:${createHash('sha256').update(url).digest('hex')}`, sourceUrl: url };
  }

  private requireRole(actor: Actor, role: string) {
    if (actor.role !== role) throw new ForbiddenException(`This action requires the ${role.toLowerCase().replace('_', ' ')} role`);
  }

  private assertOwner(actor: Actor, ownerId: string | undefined, role: string) {
    if (!ownerId) throw new NotFoundException('The requested record was not found');
    this.requireRole(actor, role);
    if (actor.id !== ownerId) throw new ForbiddenException('You can only manage records belonging to your account');
  }
}

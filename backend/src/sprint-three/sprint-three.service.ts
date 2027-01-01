import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ListingStatus, Prisma, ProjectStatus, ReportStatus, UserStatus } from '@prisma/client';
import { PrismaService } from '../database/prisma.service.js';
import { privateUploadsDirectory } from '../media/media.service.js';
import { join } from 'node:path';
import type {
  AdminUserQueryDto,
  MilestoneStatusDto,
  NaturalSearchDto,
  NotificationReadDto,
  ProgressInputDto,
  ProjectInputDto,
  ProjectStatusDto,
  RecommendationDto,
  ReportInputDto,
  ReportReviewDto,
  UserStatusDto,
} from './sprint-three.dto.js';

export type SprintActor = { id: string; role: string };

@Injectable()
export class SprintThreeService {
  constructor(private readonly prisma: PrismaService) {}

  async createProject(actor: SprintActor, input: ProjectInputDto) {
    this.requireRole(actor, ['LANDLORD']);
    const contractorId = input.contractorId
      ? await this.contractorId(input.contractorId)
      : null;
    return this.prisma.constructionProject.create({
      data: {
        ownerId: actor.id,
        contractorId,
        title: input.title.trim(),
        description: input.description.trim(),
        locationText: input.locationText.trim(),
        budget: input.budget ? this.money(input.budget) : undefined,
        status: ProjectStatus.PLANNING,
        milestones: {
          create: input.milestones.map((milestone, displayOrder) => ({
            title: milestone.title.trim(),
            description: milestone.description?.trim(),
            dueDate: milestone.dueDate ? new Date(milestone.dueDate) : undefined,
            displayOrder,
          })),
        },
      },
      include: this.projectInclude,
    });
  }

  async projects(actor: SprintActor) {
    const where: Prisma.ConstructionProjectWhereInput = actor.role === 'ADMIN'
      ? {}
      : { OR: [{ ownerId: actor.id }, { contractor: { userId: actor.id } }] };
    return this.prisma.constructionProject.findMany({
      where,
      include: this.projectInclude,
      orderBy: { updatedAt: 'desc' },
      take: 100,
    });
  }

  async project(actor: SprintActor, id: string) {
    const project = await this.prisma.constructionProject.findUnique({
      where: { id },
      include: this.projectInclude,
    });
    if (!project) throw new NotFoundException('Construction project was not found');
    this.assertProjectAccess(actor, project.ownerId, project.contractor?.userId);
    return project;
  }

  async updateProjectStatus(actor: SprintActor, id: string, input: ProjectStatusDto) {
    const project = await this.prisma.constructionProject.findUnique({ where: { id } });
    if (!project) throw new NotFoundException('Construction project was not found');
    if (project.ownerId !== actor.id && actor.role !== 'ADMIN') {
      throw new ForbiddenException('Only the project owner can change its status');
    }
    return this.prisma.constructionProject.update({
      where: { id },
      data: { status: input.status },
      include: this.projectInclude,
    });
  }

  async updateMilestoneStatus(actor: SprintActor, id: string, input: MilestoneStatusDto) {
    const milestone = await this.prisma.projectMilestone.findUnique({ where: { id }, include: { project: { include: { contractor: { select: { userId: true } } } } } });
    if (!milestone) throw new NotFoundException('Project milestone was not found');
    this.assertProjectAccess(actor, milestone.project.ownerId, milestone.project.contractor?.userId);
    return this.prisma.projectMilestone.update({ where: { id }, data: { status: input.status, completedAt: input.status === 'COMPLETED' ? new Date() : null } });
  }

  async addProgress(actor: SprintActor, id: string, input: ProgressInputDto) {
    const project = await this.prisma.constructionProject.findUnique({
      where: { id },
      include: { contractor: { select: { userId: true } } },
    });
    if (!project) throw new NotFoundException('Construction project was not found');
    this.assertProjectAccess(actor, project.ownerId, project.contractor?.userId);
    if (input.milestoneId) {
      const milestone = await this.prisma.projectMilestone.findFirst({
        where: { id: input.milestoneId, projectId: id },
      });
      if (!milestone) throw new BadRequestException('Milestone does not belong to this project');
    }
    if (input.expenseAmount && !input.expenseDescription) {
      throw new BadRequestException('Expense description is required with an amount');
    }
    if (input.expenseDescription && !input.expenseAmount) {
      throw new BadRequestException('Expense amount is required with a description');
    }
    const update = await this.prisma.$transaction(async (tx) => {
      const progress = await tx.progressUpdate.create({
        data: {
          projectId: id,
          milestoneId: input.milestoneId,
          authorId: actor.id,
          note: input.note.trim(),
          media: {
            create: (input.mediaUrls ?? []).map((url) => ({ storageKey: this.uploadKey(url) })),
          },
        },
      });
      if (input.expenseAmount && input.expenseDescription) {
        await tx.projectExpense.create({
          data: {
            projectId: id,
            updateId: progress.id,
            description: input.expenseDescription.trim(),
            amount: this.money(input.expenseAmount),
            spentAt: input.spentAt ? new Date(input.spentAt) : new Date(),
          },
        });
      }
      if (project.ownerId !== actor.id) {
        await tx.notification.create({
          data: {
            userId: project.ownerId,
            title: 'Construction progress updated',
            body: `${project.title}: ${input.note.trim().slice(0, 800)}`,
          },
        });
      }
      return tx.progressUpdate.findUniqueOrThrow({
        where: { id: progress.id },
        include: { author: { include: { profile: true } }, media: true, expenses: true, milestone: true },
      });
    });
    return update;
  }

  async projectMediaFile(actor: SprintActor, id: string, filename: string) {
    if (!/^[a-f0-9-]{36}\.(jpg|png|webp)$/i.test(filename)) throw new NotFoundException('Progress photo was not found');
    const media = await this.prisma.progressMedia.findFirst({
      where: { storageKey: filename, update: { projectId: id } },
      include: { update: { include: { project: { include: { contractor: { select: { userId: true } } } } } } },
    });
    if (!media) throw new NotFoundException('Progress photo was not found');
    this.assertProjectAccess(actor, media.update.project.ownerId, media.update.project.contractor?.userId);
    return join(privateUploadsDirectory, filename);
  }

  async recommendations(actor: SprintActor, input: RecommendationDto) {
    const maxBudget = input.maxBudget ? this.money(input.maxBudget) : undefined;
    const amenities = (input.amenities ?? []).map((value) => value.trim()).filter(Boolean);
    const rows = await this.prisma.propertyListing.findMany({
      where: {
        status: ListingStatus.ACTIVE,
        monthlyRent: maxBudget ? { lte: maxBudget } : undefined,
        propertyType: input.propertyType as never,
        location: input.city ? { city: { contains: input.city.trim(), mode: 'insensitive' } } : undefined,
        AND: amenities.map((name) => ({ amenities: { some: { amenity: { name: { equals: name, mode: 'insensitive' } } } } })),
      },
      include: { location: true, images: { orderBy: { displayOrder: 'asc' } }, amenities: { include: { amenity: true } }, owner: { include: { profile: true } } },
      take: 100,
    });
    const ranked = rows.map((property) => {
      const matchedAmenities = property.amenities.filter(({ amenity }) => amenities.some((name) => name.toLowerCase() === amenity.name.toLowerCase())).length;
      const budgetFit = maxBudget ? Math.max(0, 1 - Number(property.monthlyRent) / Number(maxBudget)) : 0.5;
      const score = (input.city ? 30 : 0) + (input.propertyType ? 25 : 0) + matchedAmenities * 15 + budgetFit * 30;
      return { ...property, recommendation: { score: Math.round(score), reasons: [input.city && property.location.city.toLowerCase().includes(input.city.toLowerCase()) ? `In ${property.location.city}` : null, input.propertyType && property.propertyType === input.propertyType ? `${input.propertyType.toLowerCase()} match` : null, ...property.amenities.filter(({ amenity }) => amenities.some((name) => name.toLowerCase() === amenity.name.toLowerCase())).map(({ amenity }) => `${amenity.name} available`), maxBudget && Number(property.monthlyRent) <= Number(maxBudget) ? 'Within your budget' : null].filter(Boolean) } };
    }).sort((a, b) => b.recommendation.score - a.recommendation.score || Number(a.monthlyRent) - Number(b.monthlyRent));
    return { method: 'Transparent preference ranking', results: ranked.slice(0, 30), requestedBy: actor.id };
  }

  async naturalSearch(input: NaturalSearchDto) {
    const query = input.query.trim();
    const city = ['lahore', 'karachi', 'islamabad', 'rawalpindi', 'faisalabad', 'multan', 'peshawar', 'quetta'].find((name) => query.toLowerCase().includes(name));
    const budgetMatch = query.match(/(?:under|below|upto|up to|maximum|max|budget(?: of)?|less than)\s*(?:pkr\s*)?([\d,]+(?:\.\d{1,2})?)/i) ?? query.match(/([\d,]+)\s*(?:pkr|rupees)/i);
    const maxRent = budgetMatch ? budgetMatch[1].replaceAll(',', '') : undefined;
    const type = /hostel|dorm|bed/i.test(query) ? 'hostel' : /room/i.test(query) ? 'room' : /house/i.test(query) ? 'house' : /apartment|flat/i.test(query) ? 'apartment' : undefined;
    const amenityNames = ['Furnished', 'Wi-Fi', 'Air Conditioning', 'Parking', 'Laundry', 'Attached Bathroom', 'Kitchen', 'Security', 'Meals'];
    const amenities = amenityNames.filter((name) => query.toLowerCase().includes(name.toLowerCase()));
    const results = await this.prisma.propertyListing.findMany({
      where: {
        status: ListingStatus.ACTIVE,
        monthlyRent: maxRent ? { lte: this.money(maxRent) } : undefined,
        propertyType: type && type !== 'hostel' && type !== 'room' ? type.toUpperCase() as never : type === 'room' ? 'ROOM' : undefined,
        location: city ? { city: { contains: city, mode: 'insensitive' } } : undefined,
        AND: amenities.map((name) => ({ amenities: { some: { amenity: { name: { equals: name, mode: 'insensitive' } } } } })),
      },
      include: { location: true, images: { orderBy: { displayOrder: 'asc' } }, amenities: { include: { amenity: true } }, owner: { include: { profile: true } } },
      take: 30,
    });
    const hostels = type === 'hostel' ? await this.prisma.hostel.findMany({
      where: { status: ListingStatus.ACTIVE, location: city ? { city: { contains: city, mode: 'insensitive' } } : undefined, rooms: { some: { monthlyPrice: maxRent ? { lte: this.money(maxRent) } : undefined, beds: { some: { isAvailable: true } } } } },
      include: { location: true, images: { orderBy: { displayOrder: 'asc' } }, rooms: { include: { beds: { where: { isAvailable: true } }, amenities: { include: { amenity: true } } } } },
      take: 30,
    }) : [];
    return { parsed: { city: city ?? null, maxMonthlyRent: maxRent ?? null, type: type ?? null, amenities }, properties: results, hostels, explanation: results.length + hostels.length ? 'These results match filters extracted from your request and current Homezy listing data.' : 'No Homezy listing currently matches the details extracted from your request. Try changing the location, budget, or facilities.' };
  }

  async askAssistant(input: NaturalSearchDto) {
    const query = input.query.trim();
    if (/how (?:do|can) i|what is homezy|homezy feature|what can homezy|payment transfer/i.test(query)) {
      return { answer: 'Homezy helps people discover rental properties, hostels, and contractors, manage rent records, and share construction progress. It does not transfer money, certify ownership, or independently verify listings or construction updates.', sources: ['Homezy product scope'], unavailable: false };
    }
    const search = await this.naturalSearch(input);
    const listingCount = search.properties.length + search.hostels.length;
    const examples = [
      ...search.properties.slice(0, 3).map((item) => `${item.title} in ${item.location.city}, PKR ${String(item.monthlyRent)}/month`),
      ...search.hostels.slice(0, 3).map((item) => `${item.name} in ${item.location.city}`),
    ];
    return listingCount
      ? { answer: `${listingCount} current Homezy option${listingCount === 1 ? '' : 's'} match the details I could identify: ${examples.join('; ')}. Availability and listing details are submitted by users and are not independently verified.`, sources: [...search.properties.map((item) => `Property ${item.id}`), ...search.hostels.map((item) => `Hostel ${item.id}`)], unavailable: false }
      : { answer: 'I could not find matching information in the current Homezy records. Try a different city, budget, or property type. I do not have enough approved data to answer beyond that.', sources: [], unavailable: true };
  }

  async createReport(actor: SprintActor, input: ReportInputDto) {
    const targets = [input.propertyListingId, input.hostelId, input.contractorId].filter(Boolean).length;
    if (targets !== 1) {
      throw new BadRequestException('Choose exactly one property, hostel, or contractor to report');
    }
    if (input.propertyListingId) {
      const listing = await this.prisma.propertyListing.findUnique({ where: { id: input.propertyListingId }, select: { id: true, ownerId: true } });
      if (!listing) throw new NotFoundException('Property listing was not found');
      if (listing.ownerId === actor.id) throw new BadRequestException('You cannot report your own listing');
    }
    if (input.hostelId) {
      const hostel = await this.prisma.hostel.findUnique({ where: { id: input.hostelId }, select: { id: true, managerId: true } });
      if (!hostel) throw new NotFoundException('Hostel listing was not found');
      if (hostel.managerId === actor.id) throw new BadRequestException('You cannot report your own hostel');
    }
    if (input.contractorId && !(await this.prisma.contractorProfile.findUnique({ where: { id: input.contractorId } }))) {
      throw new NotFoundException('Contractor profile was not found');
    }
    return this.prisma.contentReport.create({ data: { authorId: actor.id, propertyListingId: input.propertyListingId, hostelId: input.hostelId, contractorId: input.contractorId, reason: input.reason.trim() } });
  }

  async myReports(actor: SprintActor) {
    return this.prisma.contentReport.findMany({ where: { authorId: actor.id }, include: { propertyListing: { select: { id: true, title: true } }, hostel: { select: { id: true, name: true } }, contractor: { select: { id: true, displayName: true } } }, orderBy: { createdAt: 'desc' }, take: 100 });
  }

  async adminReports(actor: SprintActor) {
    this.requireRole(actor, ['ADMIN']);
    return this.prisma.contentReport.findMany({ include: { author: { include: { profile: true } }, propertyListing: true, hostel: true, contractor: true }, orderBy: { createdAt: 'desc' }, take: 200 });
  }

  async reviewReport(actor: SprintActor, id: string, input: ReportReviewDto) {
    this.requireRole(actor, ['ADMIN']);
    const report = await this.prisma.contentReport.findUnique({ where: { id } });
    if (!report) throw new NotFoundException('Report was not found');
    return this.prisma.$transaction(async (tx) => {
      const reviewed = await tx.contentReport.update({ where: { id }, data: { status: input.status, reviewerId: actor.id, resolutionNote: input.resolutionNote?.trim() ?? null } });
      if (input.status === ReportStatus.RESOLVED && report.propertyListingId) {
        await tx.propertyListing.updateMany({ where: { id: report.propertyListingId }, data: { status: ListingStatus.PAUSED } });
      }
      if (input.status === ReportStatus.RESOLVED && report.hostelId) {
        await tx.hostel.updateMany({ where: { id: report.hostelId }, data: { status: ListingStatus.PAUSED } });
      }
      if (input.status === ReportStatus.RESOLVED && report.contractorId) {
        const contractor = await tx.contractorProfile.findUnique({ where: { id: report.contractorId }, select: { userId: true } });
        if (contractor) await tx.user.updateMany({ where: { id: contractor.userId }, data: { status: UserStatus.SUSPENDED } });
      }
      await tx.notification.create({ data: { userId: report.authorId, title: 'Report reviewed', body: `Your report status is now ${input.status.toLowerCase().replaceAll('_', ' ')}.` } });
      return reviewed;
    });
  }

  async activity(actor: SprintActor) {
    this.requireRole(actor, ['ADMIN']);
    const [users, activeUsers, properties, hostels, contractors, projects, openReports, openEnquiries, recentUsers, recentReports] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { status: UserStatus.ACTIVE } }),
      this.prisma.propertyListing.count(),
      this.prisma.hostel.count(),
      this.prisma.contractorProfile.count(),
      this.prisma.constructionProject.count(),
      this.prisma.contentReport.count({ where: { status: { in: [ReportStatus.OPEN, ReportStatus.UNDER_REVIEW] } } }),
      this.prisma.enquiry.count({ where: { status: 'OPEN' } }),
      this.prisma.user.findMany({ select: { id: true, email: true, status: true, createdAt: true, role: { select: { name: true } }, profile: { select: { displayName: true } } }, orderBy: { createdAt: 'desc' }, take: 8 }),
      this.prisma.contentReport.findMany({ select: { id: true, status: true, createdAt: true }, orderBy: { createdAt: 'desc' }, take: 8 }),
    ]);
    return { counts: { users, activeUsers, properties, hostels, contractors, projects, openReports, openEnquiries }, recentUsers, recentReports };
  }

  async adminUsers(actor: SprintActor, query: AdminUserQueryDto) {
    this.requireRole(actor, ['ADMIN']);
    const search = query.search?.trim();
    return this.prisma.user.findMany({
      where: search ? { OR: [{ email: { contains: search, mode: 'insensitive' } }, { profile: { displayName: { contains: search, mode: 'insensitive' } } }] } : undefined,
      select: { id: true, email: true, status: true, createdAt: true, role: { select: { name: true, displayName: true } }, profile: { select: { displayName: true } } },
      orderBy: { createdAt: 'desc' },
      skip: ((query.page ?? 1) - 1) * 25,
      take: 25,
    });
  }

  async updateUserStatus(actor: SprintActor, id: string, input: UserStatusDto) {
    this.requireRole(actor, ['ADMIN']);
    if (id === actor.id) throw new BadRequestException('Administrators cannot change their own account status');
    const user = await this.prisma.user.findUnique({ where: { id }, include: { role: true } });
    if (!user) throw new NotFoundException('User was not found');
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({ where: { id }, data: { status: input.status }, select: { id: true, email: true, status: true } });
      if (input.status === UserStatus.SUSPENDED) await tx.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
      await tx.notification.create({ data: { userId: id, title: 'Account status updated', body: `Your account is ${input.status.toLowerCase()}. Contact Homezy support if you need help.` } });
      return updated;
    });
  }

  async notifications(actor: SprintActor) {
    const rows = await this.prisma.notification.findMany({ where: { userId: actor.id }, orderBy: { createdAt: 'desc' }, take: 100 });
    return { unread: rows.filter((row) => !row.readAt).length, items: rows };
  }

  async markNotificationsRead(actor: SprintActor, input: NotificationReadDto) {
    const result = await this.prisma.notification.updateMany({ where: { id: { in: input.ids }, userId: actor.id, readAt: null }, data: { readAt: new Date() } });
    return { updated: result.count };
  }

  private readonly projectInclude = {
    owner: { select: { id: true, profile: { select: { displayName: true } } } },
    contractor: { select: { id: true, userId: true, displayName: true } },
    milestones: { orderBy: { displayOrder: 'asc' as const } },
    updates: { include: { author: { select: { id: true, profile: { select: { displayName: true } } } }, milestone: true, media: true, expenses: true }, orderBy: { createdAt: 'desc' as const } },
    expenses: { orderBy: { spentAt: 'desc' as const } },
  };

  private assertProjectAccess(actor: SprintActor, ownerId: string, contractorUserId?: string) {
    if (actor.role !== 'ADMIN' && ownerId !== actor.id && contractorUserId !== actor.id) {
      throw new ForbiddenException('You do not have access to this construction project');
    }
  }

  private requireRole(actor: SprintActor, roles: string[]) {
    if (!roles.includes(actor.role)) throw new ForbiddenException('Your account role cannot perform this action');
  }

  private async contractorId(id: string) {
    const contractor = await this.prisma.contractorProfile.findUnique({ where: { id }, select: { id: true } });
    if (!contractor) throw new NotFoundException('Contractor profile was not found');
    return contractor.id;
  }

  private money(value: string) {
    if (!/^\d{1,12}(\.\d{1,2})?$/.test(value)) throw new BadRequestException('Money must be a non-negative amount with up to two decimal places');
    return new Prisma.Decimal(value);
  }

  private uploadKey(url: string) {
    const key = url.replace(/^\/?uploads\//, '').trim();
    if (!/^[a-f0-9-]{36}\.(jpg|png|webp)$/i.test(key)) throw new BadRequestException('Progress photos must use an uploaded Homezy image');
    return key;
  }
}

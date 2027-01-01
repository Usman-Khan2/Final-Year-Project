import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { SessionGuard } from '../auth/session.guard.js';
import {
  ActiveStateDto,
  AvailabilityDto,
  AgreementInputDto,
  ChargeInputDto,
  ContractorInputDto,
  ContractorSearchDto,
  EnquiryDto,
  EnquiryStatusDto,
  HostelInputDto,
  HostelRoomInputDto,
  HostelSearchDto,
  PaymentInputDto,
  PropertyInputDto,
  PropertySearchDto,
} from './marketplace.dto.js';
import { type Actor, MarketplaceService } from './marketplace.service.js';

type ActorRequest = Request & { homezyUser?: Actor };

@Controller('api/v1')
@UseGuards(SessionGuard)
export class MarketplaceController {
  constructor(private readonly marketplace: MarketplaceService) {}

  @Get('properties')
  properties(@Req() request: ActorRequest, @Query() filters: PropertySearchDto) {
    return this.marketplace.properties(filters, request.homezyUser!);
  }

  @Get('properties/:id')
  property(@Param('id', ParseUUIDPipe) id: string) {
    return this.marketplace.property(id);
  }

  @Post('properties')
  createProperty(@Req() request: ActorRequest, @Body() input: PropertyInputDto) {
    return this.marketplace.createProperty(request.homezyUser!, input);
  }

  @Put('properties/:id')
  updateProperty(@Req() request: ActorRequest, @Param('id', ParseUUIDPipe) id: string, @Body() input: PropertyInputDto) {
    return this.marketplace.updateProperty(request.homezyUser!, id, input);
  }

  @Patch('properties/:id/status')
  propertyStatus(@Req() request: ActorRequest, @Param('id', ParseUUIDPipe) id: string, @Body() input: ActiveStateDto) {
    return this.marketplace.setPropertyStatus(request.homezyUser!, id, input.active);
  }

  @Post('properties/:id/enquiries')
  propertyEnquiry(@Req() request: ActorRequest, @Param('id', ParseUUIDPipe) id: string, @Body() input: EnquiryDto) {
    return this.marketplace.createPropertyEnquiry(request.homezyUser!, id, input.message);
  }

  @Get('hostels')
  hostels(@Query() filters: HostelSearchDto) {
    return this.marketplace.hostels(filters);
  }

  @Get('hostels/:id')
  hostel(@Param('id', ParseUUIDPipe) id: string) {
    return this.marketplace.hostel(id);
  }

  @Post('hostels')
  createHostel(@Req() request: ActorRequest, @Body() input: HostelInputDto) {
    return this.marketplace.createHostel(request.homezyUser!, input);
  }

  @Put('hostels/:id')
  updateHostel(@Req() request: ActorRequest, @Param('id', ParseUUIDPipe) id: string, @Body() input: HostelInputDto) {
    return this.marketplace.updateHostel(request.homezyUser!, id, input);
  }

  @Post('hostels/:id/rooms')
  addRoom(@Req() request: ActorRequest, @Param('id', ParseUUIDPipe) id: string, @Body() input: HostelRoomInputDto) {
    return this.marketplace.addHostelRoom(request.homezyUser!, id, input);
  }

  @Patch('hostel-beds/:id/availability')
  bedAvailability(@Req() request: ActorRequest, @Param('id', ParseUUIDPipe) id: string, @Body() input: AvailabilityDto) {
    return this.marketplace.updateBedAvailability(request.homezyUser!, id, input.available);
  }

  @Post('hostels/:id/enquiries')
  hostelEnquiry(@Req() request: ActorRequest, @Param('id', ParseUUIDPipe) id: string, @Body() input: EnquiryDto) {
    return this.marketplace.createHostelEnquiry(request.homezyUser!, id, input.message);
  }

  @Get('rent/tenants')
  tenants(@Req() request: ActorRequest) {
    return this.marketplace.tenantAccounts(request.homezyUser!);
  }

  @Get('rent/agreements')
  agreements(@Req() request: ActorRequest) {
    return this.marketplace.agreements(request.homezyUser!);
  }

  @Post('rent/agreements')
  createAgreement(@Req() request: ActorRequest, @Body() input: AgreementInputDto) {
    return this.marketplace.createAgreement(request.homezyUser!, input);
  }

  @Post('rent/charges')
  createCharge(@Req() request: ActorRequest, @Body() input: ChargeInputDto) {
    return this.marketplace.createCharge(request.homezyUser!, input);
  }

  @Post('rent/payments')
  createPayment(@Req() request: ActorRequest, @Body() input: PaymentInputDto) {
    return this.marketplace.createPayment(request.homezyUser!, input);
  }

  @Get('contractor-categories')
  contractorCategories() {
    return this.marketplace.contractorCategories();
  }

  @Get('contractors')
  contractors(@Req() request: ActorRequest, @Query() filters: ContractorSearchDto) {
    return this.marketplace.contractors(filters, request.homezyUser!);
  }

  @Get('contractors/me')
  contractorMe(@Req() request: ActorRequest) {
    return this.marketplace.contractor(request.homezyUser!);
  }

  @Put('contractors/me')
  saveContractor(@Req() request: ActorRequest, @Body() input: ContractorInputDto) {
    return this.marketplace.saveContractor(request.homezyUser!, input);
  }

  @Post('contractors/:id/enquiries')
  contractorEnquiry(@Req() request: ActorRequest, @Param('id', ParseUUIDPipe) id: string, @Body() input: EnquiryDto) {
    return this.marketplace.createContractorEnquiry(request.homezyUser!, id, input.message);
  }

  @Get('enquiries')
  enquiries(@Req() request: ActorRequest) {
    return this.marketplace.enquiries(request.homezyUser!);
  }

  @Patch('enquiries/:id/status')
  enquiryStatus(@Req() request: ActorRequest, @Param('id', ParseUUIDPipe) id: string, @Body() input: EnquiryStatusDto) {
    return this.marketplace.respondToEnquiry(request.homezyUser!, id, input.status);
  }
}

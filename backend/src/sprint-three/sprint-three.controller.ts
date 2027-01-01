import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import type { Response } from 'express';
import { SessionGuard } from '../auth/session.guard.js';
import type { SprintActor } from './sprint-three.service.js';
import {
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
import { SprintThreeService } from './sprint-three.service.js';

type ActorRequest = Request & { homezyUser?: SprintActor };

@Controller('api/v1')
@UseGuards(SessionGuard)
export class SprintThreeController {
  constructor(private readonly features: SprintThreeService) {}

  @Get('construction/projects')
  projects(@Req() request: ActorRequest) {
    return this.features.projects(request.homezyUser!);
  }

  @Post('construction/projects')
  createProject(@Req() request: ActorRequest, @Body() input: ProjectInputDto) {
    return this.features.createProject(request.homezyUser!, input);
  }

  @Get('construction/projects/:id')
  project(@Req() request: ActorRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.features.project(request.homezyUser!, id);
  }

  @Patch('construction/projects/:id/status')
  updateProjectStatus(@Req() request: ActorRequest, @Param('id', ParseUUIDPipe) id: string, @Body() input: ProjectStatusDto) {
    return this.features.updateProjectStatus(request.homezyUser!, id, input);
  }

  @Patch('construction/milestones/:id/status')
  updateMilestoneStatus(@Req() request: ActorRequest, @Param('id', ParseUUIDPipe) id: string, @Body() input: MilestoneStatusDto) {
    return this.features.updateMilestoneStatus(request.homezyUser!, id, input);
  }

  @Post('construction/projects/:id/updates')
  addProgress(@Req() request: ActorRequest, @Param('id', ParseUUIDPipe) id: string, @Body() input: ProgressInputDto) {
    return this.features.addProgress(request.homezyUser!, id, input);
  }

  @Get('construction/projects/:id/media/:filename')
  async projectMedia(@Req() request: ActorRequest, @Param('id', ParseUUIDPipe) id: string, @Param('filename') filename: string, @Res() response: Response) {
    const path = await this.features.projectMediaFile(request.homezyUser!, id, filename);
    response.sendFile(path);
  }

  @Post('discovery/recommendations')
  recommendations(@Req() request: ActorRequest, @Body() input: RecommendationDto) {
    return this.features.recommendations(request.homezyUser!, input);
  }

  @Post('discovery/natural-search')
  naturalSearch(@Body() input: NaturalSearchDto) {
    return this.features.naturalSearch(input);
  }

  @Post('assistant/ask')
  assistant(@Body() input: NaturalSearchDto) {
    return this.features.askAssistant(input);
  }

  @Post('reports')
  createReport(@Req() request: ActorRequest, @Body() input: ReportInputDto) {
    return this.features.createReport(request.homezyUser!, input);
  }

  @Get('reports/mine')
  myReports(@Req() request: ActorRequest) {
    return this.features.myReports(request.homezyUser!);
  }

  @Get('admin/reports')
  adminReports(@Req() request: ActorRequest) {
    return this.features.adminReports(request.homezyUser!);
  }

  @Patch('admin/reports/:id')
  reviewReport(@Req() request: ActorRequest, @Param('id', ParseUUIDPipe) id: string, @Body() input: ReportReviewDto) {
    return this.features.reviewReport(request.homezyUser!, id, input);
  }

  @Get('admin/activity')
  activity(@Req() request: ActorRequest) {
    return this.features.activity(request.homezyUser!);
  }

  @Get('admin/users')
  adminUsers(@Req() request: ActorRequest, @Query() query: AdminUserQueryDto) {
    return this.features.adminUsers(request.homezyUser!, query);
  }

  @Patch('admin/users/:id/status')
  updateUserStatus(@Req() request: ActorRequest, @Param('id', ParseUUIDPipe) id: string, @Body() input: UserStatusDto) {
    return this.features.updateUserStatus(request.homezyUser!, id, input);
  }

  @Get('notifications')
  notifications(@Req() request: ActorRequest) {
    return this.features.notifications(request.homezyUser!);
  }

  @Patch('notifications/read')
  markNotificationsRead(@Req() request: ActorRequest, @Body() input: NotificationReadDto) {
    return this.features.markNotificationsRead(request.homezyUser!, input);
  }
}

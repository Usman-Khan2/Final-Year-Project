import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { PrismaService } from '../database/prisma.service.js';
import { SessionGuard } from '../auth/session.guard.js';
import { PermissionsGuard } from '../auth/permissions.guard.js';
import { RequirePermissions } from '../auth/require-permissions.decorator.js';
import { UpdateProfileDto } from './update-profile.dto.js';

type AuthenticatedRequest = Request & { homezyUser?: { id: string } };

@Controller('api/v1/profile')
@UseGuards(SessionGuard, PermissionsGuard)
export class ProfilesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @RequirePermissions('profile:read:self')
  async get(@Req() request: AuthenticatedRequest) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: request.homezyUser!.id },
      include: { role: true, profile: true },
    });
    return {
      id: user.id,
      email: user.email,
      role: user.role.name,
      roleLabel: user.role.displayName,
      displayName: user.profile?.displayName ?? '',
      phone: user.profile?.phone ?? '',
      createdAt: user.createdAt,
    };
  }

  @Patch()
  @RequirePermissions('profile:update:self')
  async update(
    @Req() request: AuthenticatedRequest,
    @Body() body: UpdateProfileDto,
  ) {
    if (Object.keys(body).length === 0)
      throw new BadRequestException(
        'Provide at least one profile field to update',
      );
    if (body.displayName !== undefined && body.displayName.trim().length < 2)
      throw new BadRequestException(
        'Name must contain at least two characters',
      );
    const profile = await this.prisma.profile.upsert({
      where: { userId: request.homezyUser!.id },
      create: {
        userId: request.homezyUser!.id,
        displayName: body.displayName?.trim() ?? '',
        phone: body.phone?.trim() || null,
      },
      update: {
        displayName: body.displayName?.trim(),
        phone: body.phone?.trim() || (body.phone === '' ? null : undefined),
      },
    });
    return { displayName: profile.displayName, phone: profile.phone ?? '' };
  }
}

import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PermissionsGuard } from '../auth/permissions.guard.js';
import { SessionGuard } from '../auth/session.guard.js';
import { ProfilesController } from './profiles.controller.js';

@Module({
  imports: [AuthModule],
  controllers: [ProfilesController],
  providers: [SessionGuard, PermissionsGuard],
})
export class ProfilesModule {}

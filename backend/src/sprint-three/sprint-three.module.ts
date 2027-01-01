import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { DatabaseModule } from '../database/database.module.js';
import { SprintThreeController } from './sprint-three.controller.js';
import { SprintThreeService } from './sprint-three.service.js';

@Module({
  imports: [AuthModule, DatabaseModule],
  controllers: [SprintThreeController],
  providers: [SprintThreeService],
})
export class SprintThreeModule {}

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AuthModule } from './auth/auth.module.js';
import { DatabaseModule } from './database/database.module.js';
import { ProfilesModule } from './profiles/profiles.module.js';
import { MarketplaceModule } from './marketplace/marketplace.module.js';
import { MediaModule } from './media/media.module.js';
import { SprintThreeModule } from './sprint-three/sprint-three.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    AuthModule,
    ProfilesModule,
    MarketplaceModule,
    MediaModule,
    SprintThreeModule,
  ],
  controllers: [AppController],
})
export class AppModule {}

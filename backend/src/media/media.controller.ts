import {
  Controller,
  ParseFilePipeBuilder,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request } from 'express';
import { SessionGuard } from '../auth/session.guard.js';
import type { Actor } from '../marketplace/marketplace.service.js';
import { type ImageUpload, MediaService } from './media.service.js';

type ActorRequest = Request & { homezyUser?: Actor };

@Controller('api/v1/media')
@UseGuards(SessionGuard)
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Post('images')
  @UseInterceptors(FileInterceptor('image', { limits: { fileSize: 5 * 1024 * 1024 } }))
  uploadImage(
    @Req() request: ActorRequest,
    @UploadedFile(new ParseFilePipeBuilder()
      .addFileTypeValidator({ fileType: /^image\/(jpeg|png|webp)$/ })
      .addMaxSizeValidator({ maxSize: 5 * 1024 * 1024 })
      .build({ fileIsRequired: true })) file: ImageUpload,
  ) {
    return this.media.saveImage(request.homezyUser!.role, file);
  }

  @Post('private-images')
  @UseInterceptors(FileInterceptor('image', { limits: { fileSize: 5 * 1024 * 1024 } }))
  uploadPrivateImage(
    @Req() request: ActorRequest,
    @UploadedFile(new ParseFilePipeBuilder()
      .addFileTypeValidator({ fileType: /^image\/(jpeg|png|webp)$/ })
      .addMaxSizeValidator({ maxSize: 5 * 1024 * 1024 })
      .build({ fileIsRequired: true })) file: ImageUpload,
  ) {
    return this.media.savePrivateImage(request.homezyUser!.role, file);
  }
}

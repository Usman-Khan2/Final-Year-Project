import { ForbiddenException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export type ImageUpload = { mimetype: string; buffer: Buffer };

export const uploadsDirectory = process.env.HOMEZY_UPLOADS_DIR ?? join(process.cwd(), 'uploads');
export const privateUploadsDirectory = process.env.HOMEZY_PRIVATE_UPLOADS_DIR ?? join(process.cwd(), 'private_uploads');

@Injectable()
export class MediaService {
  async saveImage(actorRole: string, file: ImageUpload) {
    if (!['LANDLORD', 'HOSTEL_MANAGER', 'CONTRACTOR'].includes(actorRole)) throw new ForbiddenException('Your account role cannot upload listing images');
    const extension = new Map([['image/jpeg', '.jpg'], ['image/png', '.png'], ['image/webp', '.webp']]).get(file.mimetype);
    if (!extension) throw new ForbiddenException('Only JPEG, PNG, and WebP images are supported');
    await mkdir(uploadsDirectory, { recursive: true });
    const filename = `${randomUUID()}${extension}`;
    await writeFile(join(uploadsDirectory, filename), file.buffer, { flag: 'wx' });
    return { url: `/uploads/${filename}` };
  }

  async savePrivateImage(actorRole: string, file: ImageUpload) {
    if (!['LANDLORD', 'CONTRACTOR'].includes(actorRole)) throw new ForbiddenException('Your account role cannot upload construction progress photos');
    const extension = new Map([['image/jpeg', '.jpg'], ['image/png', '.png'], ['image/webp', '.webp']]).get(file.mimetype);
    if (!extension) throw new ForbiddenException('Only JPEG, PNG, and WebP images are supported');
    await mkdir(privateUploadsDirectory, { recursive: true });
    const filename = `${randomUUID()}${extension}`;
    await writeFile(join(privateUploadsDirectory, filename), file.buffer, { flag: 'wx' });
    return { key: filename };
  }
}

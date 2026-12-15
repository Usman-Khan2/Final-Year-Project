import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import type { PrismaService } from '../database/prisma.service.js';

describe('AuthService public role policy', () => {
  it('does not allow a public registration to create an administrator', async () => {
    const service = new AuthService({} as PrismaService);
    await expect(
      service.register({
        displayName: 'Example Admin',
        email: 'admin@example.test',
        phone: '+923001234567',
        password: 'SecurePassphrase123',
        role: 'ADMIN',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});

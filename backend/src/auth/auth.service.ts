import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  OnModuleInit,
} from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { verify, hash } from 'argon2';
import { PrismaService } from '../database/prisma.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';

const regularSessionDurationMs = 1000 * 60 * 60 * 12;
const rememberedSessionDurationMs = 1000 * 60 * 60 * 24 * 14;
const publicRoles = [
  'TENANT',
  'LANDLORD',
  'HOSTEL_MANAGER',
  'CONTRACTOR',
] as const;
const permissionNames = [
  'profile:read:self',
  'profile:update:self',
  'account:read:self',
  'platform:moderate',
] as const;

@Injectable()
export class AuthService implements OnModuleInit {
  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    const definitions = [
      [
        'TENANT',
        'Tenant',
        ['profile:read:self', 'profile:update:self', 'account:read:self'],
      ],
      [
        'LANDLORD',
        'Landlord',
        ['profile:read:self', 'profile:update:self', 'account:read:self'],
      ],
      [
        'HOSTEL_MANAGER',
        'Hostel Manager',
        ['profile:read:self', 'profile:update:self', 'account:read:self'],
      ],
      [
        'CONTRACTOR',
        'Contractor',
        ['profile:read:self', 'profile:update:self', 'account:read:self'],
      ],
      ['ADMIN', 'Administrator', [...permissionNames]],
    ] as const;
    for (const name of permissionNames) {
      await this.prisma.permission.upsert({
        where: { name },
        update: {},
        create: { name },
      });
    }
    for (const [name, displayName, permissions] of definitions) {
      const role = await this.prisma.role.upsert({
        where: { name },
        update: { displayName },
        create: { name, displayName },
      });
      for (const permissionName of permissions) {
        const permission = await this.prisma.permission.findUniqueOrThrow({
          where: { name: permissionName },
        });
        await this.prisma.rolePermission.upsert({
          where: {
            roleId_permissionId: {
              roleId: role.id,
              permissionId: permission.id,
            },
          },
          update: {},
          create: { roleId: role.id, permissionId: permission.id },
        });
      }
    }
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.ADMIN_INITIAL_PASSWORD;
    if (adminEmail && adminPassword && adminPassword.length >= 14) {
      const existing = await this.prisma.user.findUnique({ where: { email: adminEmail }, include: { role: true } });
      if (!existing) {
        const adminRole = await this.prisma.role.findUniqueOrThrow({ where: { name: 'ADMIN' } });
        await this.prisma.user.create({ data: { email: adminEmail, passwordHash: await hash(adminPassword), roleId: adminRole.id, profile: { create: { displayName: 'Homezy Administrator' } } } });
      }
    }
  }

  async register(input: RegisterDto) {
    const email = input.email.trim().toLowerCase();
    const roleName = publicRoles.find((role) => role === input.role);
    if (!roleName)
      throw new UnauthorizedException(
        'This role cannot be assigned during registration',
      );
    const role = await this.prisma.role.findUniqueOrThrow({
      where: { name: roleName },
    });
    const passwordHash = await hash(input.password);
    try {
      const user = await this.prisma.user.create({
        data: {
          email,
          passwordHash,
          roleId: role.id,
          profile: {
            create: {
              displayName: input.displayName.trim(),
              phone: input.phone.trim() || null,
            },
          },
        },
        include: {
          role: { include: { permissions: { include: { permission: true } } } },
          profile: true,
        },
      });
      return this.createSession(user.id, this.serializeUser(user));
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'An account with this email already exists',
        );
      }
      throw error;
    }
  }

  async login(input: LoginDto) {
    const email = input.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        role: { include: { permissions: { include: { permission: true } } } },
        profile: true,
      },
    });
    if (!user || user.status !== 'ACTIVE')
      throw new UnauthorizedException('Email or password is incorrect');
    const valid = await verify(user.passwordHash, input.password).catch(
      () => false,
    );
    if (!valid)
      throw new UnauthorizedException('Email or password is incorrect');
    return this.createSession(
      user.id,
      this.serializeUser(user),
      input.rememberMe !== false,
    );
  }

  async authenticate(token: string | undefined) {
    if (!token) throw new UnauthorizedException();
    const tokenHash = this.hashToken(token);
    const session = await this.prisma.session.findUnique({
      where: { tokenHash },
      include: {
        user: {
          include: {
            role: {
              include: { permissions: { include: { permission: true } } },
            },
            profile: true,
          },
        },
      },
    });
    if (
      !session ||
      session.revokedAt ||
      session.expiresAt <= new Date() ||
      session.user.status !== 'ACTIVE'
    ) {
      throw new UnauthorizedException();
    }
    return this.serializeUser(session.user);
  }

  async revoke(token: string | undefined) {
    if (!token) return;
    await this.prisma.session.updateMany({
      where: { tokenHash: this.hashToken(token), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async createSession(
    userId: string,
    user: ReturnType<AuthService['serializeUser']>,
    rememberMe = true,
  ) {
    const token = randomBytes(32).toString('base64url');
    const duration = rememberMe
      ? rememberedSessionDurationMs
      : regularSessionDurationMs;
    const expiresAt = new Date(Date.now() + duration);
    await this.prisma.session.create({
      data: { userId, tokenHash: this.hashToken(token), expiresAt },
    });
    return { token, expiresAt, user };
  }

  private hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  private serializeUser(user: {
    id: string;
    email: string;
    role: {
      name: string;
      displayName: string;
      permissions: { permission: { name: string } }[];
    };
    profile: { displayName: string; phone: string | null } | null;
    createdAt: Date;
  }) {
    return {
      id: user.id,
      email: user.email,
      role: user.role.name,
      roleLabel: user.role.displayName,
      permissions: user.role.permissions.map(
        ({ permission }) => permission.name,
      ),
      displayName: user.profile?.displayName ?? '',
      phone: user.profile?.phone ?? '',
      createdAt: user.createdAt,
    };
  }
}

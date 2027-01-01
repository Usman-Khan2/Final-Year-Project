import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { REQUIRED_PERMISSIONS } from './require-permissions.decorator.js';

type UserWithPermissions = { permissions: string[] };
type PermissionRequest = Request & { homezyUser?: UserWithPermissions };

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext) {
    const required =
      this.reflector.getAllAndOverride<string[]>(REQUIRED_PERMISSIONS, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];
    if (required.length === 0) return true;
    const request = context.switchToHttp().getRequest<PermissionRequest>();
    const granted = request.homezyUser?.permissions ?? [];
    if (required.every((permission) => granted.includes(permission)))
      return true;
    throw new ForbiddenException(
      'You do not have permission to perform this action',
    );
  }
}

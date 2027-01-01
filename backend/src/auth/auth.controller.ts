import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { SessionGuard } from './session.guard.js';

const cookieName = process.env.SESSION_COOKIE_NAME ?? 'homezy_session';

@Controller('api/v1/auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  async register(
    @Body() body: RegisterDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.auth.register(body);
    this.setCookie(response, result.token, result.expiresAt);
    return { user: result.user };
  }

  @Post('login')
  async login(
    @Body() body: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.auth.login(body);
    this.setCookie(response, result.token, result.expiresAt);
    return { user: result.user };
  }

  @Post('logout')
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.auth.revoke(request.cookies?.[cookieName]);
    response.clearCookie(cookieName, this.cookieOptions());
    return { success: true };
  }

  @UseGuards(SessionGuard)
  @Get('me')
  me(@Req() request: Request & { homezyUser?: unknown }) {
    return { user: request.homezyUser };
  }

  private setCookie(response: Response, token: string, expires: Date) {
    response.cookie(cookieName, token, {
      ...this.cookieOptions(),
      expires,
    });
  }

  private cookieOptions() {
    return {
      httpOnly: true,
      secure:
        process.env.SESSION_COOKIE_SECURE === 'true' ||
        (process.env.SESSION_COOKIE_SECURE !== 'false' &&
          process.env.NODE_ENV === 'production'),
      sameSite: 'lax' as const,
      path: '/api/v1',
    };
  }
}

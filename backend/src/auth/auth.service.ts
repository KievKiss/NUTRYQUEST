import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { User } from '@prisma/client';
import { compare, hash } from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { Request, Response } from 'express';
import { resolvePublicAvatarUrl } from '../common/utils/avatar.utils';
import { PrismaService } from '../prisma/prisma.service';
import {
  ForgotPasswordInput,
  LoginInput,
  RefreshTokenInput,
  RegisterInput,
  ResetPasswordInput,
} from './dto/auth.schemas';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(
    input: RegisterInput,
    context: { userAgent?: string; ipAddress?: string; response: Response },
  ) {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
    });

    if (existingUser) {
      throw new BadRequestException({
        code: 'EMAIL_ALREADY_IN_USE',
        message: 'Ja existe uma conta com este e-mail.',
      });
    }

    const user = await this.prisma.user.create({
      data: {
        fullName: input.name,
        email: input.email.toLowerCase(),
        friendCode: await this.generateUniqueFriendCode(),
        passwordHash: await hash(input.password, 12),
      },
    });

    return this.createAuthenticatedPayload(user, context);
  }

  async login(
    input: LoginInput,
    context: { userAgent?: string; ipAddress?: string; response: Response },
  ) {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
      include: { profile: true },
    });

    if (!user || !(await compare(input.password, user.passwordHash))) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'E-mail ou senha invalidos.',
      });
    }

    return this.createAuthenticatedPayload(user, context);
  }

  async refresh(
    input: RefreshTokenInput,
    request: Request,
    context: { userAgent?: string; ipAddress?: string; response: Response },
  ) {
    const refreshToken = this.extractRefreshToken(input, request);
    const payload = await this.verifyRefreshToken(refreshToken);
    const session = await this.prisma.userSession.findUnique({
      where: { id: payload.sessionId },
      include: { user: true },
    });

    if (
      !session ||
      session.userId !== payload.sub ||
      session.revokedAt ||
      session.expiresAt < new Date() ||
      !(await compare(refreshToken, session.refreshTokenHash))
    ) {
      throw new UnauthorizedException({
        code: 'INVALID_REFRESH_TOKEN',
        message: 'A sessao nao pode ser renovada.',
      });
    }

    const tokens = await this.issueTokens(session.user, session.id);
    await this.prisma.userSession.update({
      where: { id: session.id },
      data: {
        refreshTokenHash: await hash(tokens.refreshToken, 12),
        userAgent: context.userAgent ?? session.userAgent,
        ipAddress: context.ipAddress ?? session.ipAddress,
        expiresAt: tokens.refreshExpiresAt,
        revokedAt: null,
      },
    });

    this.setRefreshCookie(context.response, tokens.refreshToken, tokens.refreshExpiresAt);

    return this.buildAuthResponse(session.user, tokens);
  }

  async logout(input: RefreshTokenInput, request: Request, response: Response) {
    const refreshToken = this.extractRefreshToken(input, request, false);

    if (refreshToken) {
      try {
        const payload = await this.verifyRefreshToken(refreshToken);
        await this.prisma.userSession.updateMany({
          where: { id: payload.sessionId, userId: payload.sub, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      } catch {
        // Logout should still succeed even if the token is already invalid.
      }
    }

    this.clearRefreshCookie(response);

    return {
      loggedOut: true,
    };
  }

  async forgotPassword(input: ForgotPasswordInput) {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
    });

    if (!user) {
      return {
        accepted: true,
      };
    }

    const rawToken = randomBytes(32).toString('hex');
    const ttlMinutes = this.configService.get<number>('PASSWORD_RESET_TTL_MINUTES', 30);

    await this.prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: this.hashOpaqueToken(rawToken),
        expiresAt: new Date(Date.now() + ttlMinutes * 60_000),
      },
    });

    return {
      accepted: true,
      resetTokenPreview:
        this.configService.get<string>('NODE_ENV') === 'production' ? undefined : rawToken,
    };
  }

  async resetPassword(input: ResetPasswordInput) {
    const resetToken = await this.prisma.passwordResetToken.findFirst({
      where: {
        tokenHash: this.hashOpaqueToken(input.token),
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: { user: true },
      orderBy: { createdAt: 'desc' },
    });

    if (!resetToken) {
      throw new BadRequestException({
        code: 'INVALID_RESET_TOKEN',
        message: 'Token de redefinicao invalido ou expirado.',
      });
    }

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: resetToken.userId },
        data: { passwordHash: await hash(input.newPassword, 12) },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: resetToken.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.userSession.updateMany({
        where: { userId: resetToken.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    return {
      passwordReset: true,
    };
  }

  async getAuthenticatedUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });

    if (!user) {
      throw new UnauthorizedException({
        code: 'USER_NOT_FOUND',
        message: 'Usuario autenticado nao encontrado.',
      });
    }

    return {
      user: this.mapUser(user),
      hasCompletedOnboarding: Boolean(user.profile?.onboardingCompletedAt),
    };
  }

  private async createAuthenticatedPayload(
    user: User,
    context: { userAgent?: string; ipAddress?: string; response: Response },
  ) {
    const session = await this.prisma.userSession.create({
      data: {
        userId: user.id,
        refreshTokenHash: 'pending',
        expiresAt: new Date(),
        userAgent: context.userAgent,
        ipAddress: context.ipAddress,
      },
    });

    const tokens = await this.issueTokens(user, session.id);

    await this.prisma.userSession.update({
      where: { id: session.id },
      data: {
        refreshTokenHash: await hash(tokens.refreshToken, 12),
        expiresAt: tokens.refreshExpiresAt,
      },
    });

    this.setRefreshCookie(context.response, tokens.refreshToken, tokens.refreshExpiresAt);

    return this.buildAuthResponse(user, tokens);
  }

  private async issueTokens(user: User, sessionId: string) {
    const accessTtl = this.configService.get<string>('JWT_ACCESS_TTL', '15m');
    const refreshTtl = this.configService.get<string>('JWT_REFRESH_TTL', '30d');

    const accessToken = await this.jwtService.signAsync(
      {
        sub: user.id,
        email: user.email,
        sessionId,
        type: 'access',
      },
      {
        secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: Math.floor(this.durationToMilliseconds(accessTtl) / 1000),
      },
    );

    const refreshToken = await this.jwtService.signAsync(
      {
        sub: user.id,
        email: user.email,
        sessionId,
        type: 'refresh',
      },
      {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: Math.floor(this.durationToMilliseconds(refreshTtl) / 1000),
      },
    );

    const refreshExpiresAt = new Date(
      Date.now() + this.durationToMilliseconds(refreshTtl),
    );

    return {
      accessToken,
      refreshToken,
      refreshExpiresAt,
    };
  }

  private buildAuthResponse(
    user: User,
    tokens: { accessToken: string; refreshToken: string; refreshExpiresAt: Date },
  ) {
    return {
      user: this.mapUser(user),
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresAt: tokens.refreshExpiresAt.toISOString(),
    };
  }

  private mapUser(user: User) {
    return {
      id: user.id,
      name: user.fullName,
      nickname: user.nickname ?? null,
      email: user.email,
      avatar: resolvePublicAvatarUrl(user.avatarUrl),
      friendCode: user.friendCode,
    };
  }

  private async generateUniqueFriendCode() {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const candidate = `NQ-${randomBytes(5).toString('hex').toUpperCase()}`;
      const existing = await this.prisma.user.findUnique({
        where: { friendCode: candidate },
        select: { id: true },
      });

      if (!existing) {
        return candidate;
      }
    }

    throw new BadRequestException({
      code: 'FRIEND_CODE_GENERATION_FAILED',
      message: 'Nao foi possivel gerar um codigo de amigo unico agora.',
    });
  }

  private setRefreshCookie(response: Response, token: string, expiresAt: Date) {
    response.cookie(this.getRefreshCookieName(), token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.configService.get<string>('NODE_ENV') === 'production',
      expires: expiresAt,
      domain: this.configService.get<string>('REFRESH_COOKIE_DOMAIN') || undefined,
      path: '/api/auth',
    });
  }

  private clearRefreshCookie(response: Response) {
    response.clearCookie(this.getRefreshCookieName(), {
      path: '/api/auth',
      domain: this.configService.get<string>('REFRESH_COOKIE_DOMAIN') || undefined,
    });
  }

  private getRefreshCookieName() {
    return this.configService.get<string>('REFRESH_COOKIE_NAME', 'nutryquest_refresh_token');
  }

  private extractRefreshToken(input: RefreshTokenInput, request: Request, required = true) {
    const cookieToken = request.cookies?.[this.getRefreshCookieName()];
    const refreshToken = input.refreshToken ?? cookieToken;

    if (!refreshToken && required) {
      throw new UnauthorizedException({
        code: 'REFRESH_TOKEN_REQUIRED',
        message: 'Refresh token obrigatorio.',
      });
    }

    return refreshToken;
  }

  private async verifyRefreshToken(token?: string) {
    if (!token) {
      throw new UnauthorizedException({
        code: 'REFRESH_TOKEN_REQUIRED',
        message: 'Refresh token obrigatorio.',
      });
    }

    return this.jwtService.verifyAsync<{
      sub: string;
      email: string;
      sessionId: string;
      type: string;
    }>(token, {
      secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
    });
  }

  private hashOpaqueToken(value: string) {
    return createHash('sha256').update(value).digest('hex');
  }

  private durationToMilliseconds(value: string) {
    const match = /^(\d+)([mhd])$/.exec(value);

    if (!match) {
      return 30 * 24 * 60 * 60 * 1000;
    }

    const amount = Number(match[1]);
    const unit = match[2];

    if (unit === 'm') {
      return amount * 60_000;
    }

    if (unit === 'h') {
      return amount * 3_600_000;
    }

    return amount * 86_400_000;
  }
}

import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { randomBytes, createHash } from 'crypto';
import { RefreshToken } from '../database/models/refresh-token.model';
import { JwtPayload } from '../common/guards/jwt-auth.guard';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class TokenService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async issuePair(userId: string, email: string, role: string, meta?: { userAgent?: string | null; ip?: string | null }): Promise<TokenPair> {
    const payload: JwtPayload = { sub: userId, email, role };
    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.config.get<string>('JWT_ACCESS_SECRET'),
      expiresIn: this.config.get<string>('JWT_ACCESS_TTL') ?? '900s',
    });

    const refreshToken = randomBytes(48).toString('base64url');
    const refreshTtlDays = Number(this.config.get<string>('JWT_REFRESH_TTL')?.replace('d', '') ?? 30);
    await RefreshToken.create({
      userId,
      tokenHash: this.hashToken(refreshToken),
      userAgent: meta?.userAgent ?? null,
      ip: meta?.ip ?? null,
      expiresAt: new Date(Date.now() + refreshTtlDays * 86_400_000),
    });

    return { accessToken, refreshToken };
  }

  async rotateRefreshToken(
    rawToken: string,
    meta?: { userAgent?: string | null; ip?: string | null },
  ): Promise<TokenPair> {
    const hash = this.hashToken(rawToken);
    const stored = await RefreshToken.findOne({ where: { tokenHash: hash } });
    if (!stored || stored.revokedAt || stored.expiresAt.getTime() < Date.now()) {
      throw new Error('REFRESH_TOKEN_INVALID');
    }
    if (stored.userId) {
      await RefreshToken.update(
        { revokedAt: new Date() },
        { where: { id: stored.id } },
      );
    }
    const user = await import('../database/models/user.model').then((m) =>
      m.User.findByPk(stored.userId),
    );
    if (!user || !user.isActive) {
      throw new Error('REFRESH_TOKEN_INVALID');
    }
    return this.issuePair(user.id, user.email, user.role, meta);
  }

  async revokeRefreshToken(rawToken: string): Promise<void> {
    await RefreshToken.update(
      { revokedAt: new Date() },
      { where: { tokenHash: this.hashToken(rawToken) } },
    );
  }

  async revokeAllForUser(userId: string): Promise<void> {
    await RefreshToken.update({ revokedAt: new Date() }, { where: { userId } });
  }

  hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  /** Random binary token (hex) for verification/reset codes. */
  generateOpaqueToken(bytes = 32): string {
    return randomBytes(bytes).toString('hex');
  }
}
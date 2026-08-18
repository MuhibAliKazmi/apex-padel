import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { User } from '../database/models/user.model';
import { TokenService } from './token.service';
import {
  ChangePasswordDto,
  ForgotPasswordDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
} from './auth.dto';
import { EVENTS } from '../common/events';
import { addHours } from '../common/utils/time.utils';

const EMAIL_VERIFICATION_TTL_HOURS = 24;
const RESET_TOKEN_TTL_HOURS = 2;

@Injectable()
export class AuthService {
  constructor(
    private readonly tokenService: TokenService,
    private readonly events: EventEmitter2,
  ) {}

  async register(dto: RegisterDto, meta?: { userAgent?: string | null; ip?: string | null }) {
    const existing = await User.findOne({ where: { email: dto.email.toLowerCase() } });
    if (existing) {
      throw new ConflictException('An account with this email already exists.');
    }

    const user = await User.create({
      email: dto.email.toLowerCase(),
      passwordHash: dto.password,
      firstName: dto.firstName.trim(),
      lastName: dto.lastName.trim(),
      phone: dto.phone ?? null,
      role: 'CUSTOMER',
    });

    const pair = await this.tokenService.issuePair(user.id, user.email, user.role, meta);
    await this.sendVerificationEmail(user);
    return { user: user.toPublicJson(), ...pair };
  }

  async login(dto: LoginDto, meta?: { userAgent?: string | null; ip?: string | null }) {
    const user = await User.findOne({ where: { email: dto.email.toLowerCase() } });
    if (!user || !(await user.verifyPassword(dto.password))) {
      throw new UnauthorizedException('Incorrect email or password.');
    }
    if (!user.isActive) {
      throw new ForbiddenException('This account has been deactivated. Contact Apex reception.');
    }
    const pair = await this.tokenService.issuePair(user.id, user.email, user.role, meta);
    return { user: user.toPublicJson(), ...pair };
  }

  async refresh(refreshToken: string, meta?: { userAgent?: string | null; ip?: string | null }) {
    try {
      return await this.tokenService.rotateRefreshToken(refreshToken, meta);
    } catch {
      throw new UnauthorizedException('This session has expired. Please sign in again.');
    }
  }

  async logout(refreshToken: string): Promise<void> {
    await this.tokenService.revokeRefreshToken(refreshToken);
  }

  async logoutAll(userId: string): Promise<void> {
    await this.tokenService.revokeAllForUser(userId);
  }

  async requestEmailVerification(userId: string): Promise<void> {
    const user = await User.findByPk(userId);
    if (!user) throw new NotFoundException('User not found.');
    if (user.emailVerifiedAt) {
      throw new BadRequestException('Your email is already verified.');
    }
    await this.sendVerificationEmail(user);
  }

  async verifyEmail(token: string): Promise<void> {
    const user = await User.findOne({
      where: { verificationTokenHash: this.tokenService.hashToken(token) },
    });
    if (!user || !user.verificationTokenExpiresAt) {
      throw new BadRequestException('This verification link is invalid.');
    }
    if (new Date(user.verificationTokenExpiresAt).getTime() < Date.now()) {
      throw new BadRequestException('This verification link has expired.');
    }
    user.emailVerifiedAt = new Date();
    user.verificationTokenHash = null;
    user.verificationTokenExpiresAt = null;
    await user.save();
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<void> {
    const user = await User.findOne({ where: { email: dto.email.toLowerCase() } });
    if (!user || !user.isActive) return;
    const token = this.tokenService.generateOpaqueToken();
    user.resetTokenHash = this.tokenService.hashToken(token);
    user.resetTokenExpiresAt = addHours(new Date(), RESET_TOKEN_TTL_HOURS);
    await user.save();
    await this.events.emitAsync(EVENTS.PASSWORD_RESET, { userId: user.id, resetToken: token });
  }

  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    const user = await User.findOne({
      where: { resetTokenHash: this.tokenService.hashToken(dto.token) },
    });
    if (!user || !user.resetTokenExpiresAt) {
      throw new BadRequestException('This reset link is invalid.');
    }
    if (new Date(user.resetTokenExpiresAt).getTime() < Date.now()) {
      throw new BadRequestException('This reset link has expired. Request a new one.');
    }
    user.passwordHash = dto.password;
    user.resetTokenHash = null;
    user.resetTokenExpiresAt = null;
    await user.save();
    await this.tokenService.revokeAllForUser(user.id);
    await this.events.emitAsync(EVENTS.PASSWORD_RESET_CONFIRMED, { userId: user.id });
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<void> {
    const user = await User.findByPk(userId);
    if (!user) throw new NotFoundException('User not found.');
    if (!(await user.verifyPassword(dto.currentPassword))) {
      throw new BadRequestException('Your current password is incorrect.');
    }
    user.passwordHash = dto.newPassword;
    await user.save();
    await this.tokenService.revokeAllForUser(userId);
  }

  private async sendVerificationEmail(user: User): Promise<void> {
    const token = this.tokenService.generateOpaqueToken();
    user.verificationTokenHash = this.tokenService.hashToken(token);
    user.verificationTokenExpiresAt = addHours(new Date(), EMAIL_VERIFICATION_TTL_HOURS);
    await user.save();
    await this.events.emitAsync(EVENTS.EMAIL_VERIFICATION, { userId: user.id, token });
  }
}
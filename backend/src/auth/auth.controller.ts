import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Ip, Post, Delete } from '@nestjs/common';
import { AuthService } from './auth.service';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser, AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { Throttle } from '@nestjs/throttler';
import {
  ChangePasswordDto,
  ForgotPasswordDto,
  LoginDto,
  RefreshTokenDto,
  RegisterDto,
  ResetPasswordDto,
  VerifyEmailDto,
} from './auth.dto';

function metaFrom(headers: Record<string, string | string[]>, ip: string) {
  const ua = headers['user-agent'];
  return {
    userAgent: typeof ua === 'string' ? ua.slice(0, 250) : null,
    ip,
  };
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @Post('register')
  register(
    @Body() dto: RegisterDto,
    @Headers() headers: Record<string, string | string[]>,
    @Ip() ip: string,
  ) {
    return this.authService.register(dto, metaFrom(headers, ip));
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('login')
  login(
    @Body() dto: LoginDto,
    @Headers() headers: Record<string, string | string[]>,
    @Ip() ip: string,
  ) {
    return this.authService.login(dto, metaFrom(headers, ip));
  }

  @Public()
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Post('refresh')
  refresh(
    @Body() dto: RefreshTokenDto,
    @Headers() headers: Record<string, string | string[]>,
    @Ip() ip: string,
  ) {
    return this.authService.refresh(dto.refreshToken, metaFrom(headers, ip));
  }

  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(@Body() dto: RefreshTokenDto) {
    await this.authService.logout(dto.refreshToken);
  }

  @Post('logout-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logoutAll(@CurrentUser() user: AuthenticatedUser) {
    await this.authService.logoutAll(user.id);
  }

  @Post('email-verification/request')
  @HttpCode(HttpStatus.NO_CONTENT)
  async requestVerification(@CurrentUser() user: AuthenticatedUser) {
    await this.authService.requestEmailVerification(user.id);
  }

  @Public()
  @Post('email-verification/verify')
  @HttpCode(HttpStatus.NO_CONTENT)
  async verifyEmail(@Body() dto: VerifyEmailDto) {
    await this.authService.verifyEmail(dto.token);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('forgot-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    await this.authService.forgotPassword(dto);
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  async resetPassword(@Body() dto: ResetPasswordDto) {
    await this.authService.resetPassword(dto);
  }

  @Post('change-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  async changePassword(@CurrentUser() user: AuthenticatedUser, @Body() dto: ChangePasswordDto) {
    await this.authService.changePassword(user.id, dto);
  }

  @Get('me')
  async me(@CurrentUser() user: AuthenticatedUser) {
    const fresh = await import('../database/models/user.model').then((m) => m.User.findByPk(user.id));
    return { user: fresh?.toPublicJson() };
  }

  @Delete('me')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteAccount(@CurrentUser() user: AuthenticatedUser) {
    const fresh = await import('../database/models/user.model').then((m) => m.User.findByPk(user.id));
    if (fresh && fresh.role !== 'SUPER_ADMIN') {
      fresh.isActive = false;
      await fresh.save();
      await this.authService.logoutAll(user.id);
    }
  }
}
import {
  IsOptional, IsEmail, IsString, MinLength, MaxLength, Matches } from 'class-validator';

export class RegisterDto {
  @IsEmail({}, { message: 'Enter a valid email address.' })
  email: string;

  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters.' })
  @MaxLength(72, { message: 'Password must be at most 72 characters.' })
  @Matches(/[a-zA-Z]/, { message: 'Password must contain a letter.' })
  @Matches(/[0-9]/, { message: 'Password must contain a number.' })
  password: string;

  @IsString()
  @MinLength(1, { message: 'First name is required.' })
  @MaxLength(80)
  firstName: string;

  @IsString()
  @MinLength(1, { message: 'Last name is required.' })
  @MaxLength(80)
  lastName: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string | null;
}

export class LoginDto {
  @IsEmail({}, { message: 'Enter a valid email address.' })
  email: string;

  @IsString()
  @MinLength(1, { message: 'Password is required.' })
  password: string;
}

export class RefreshTokenDto {
  @IsString()
  @MinLength(16, { message: 'Invalid refresh token.' })
  refreshToken: string;
}

export class ForgotPasswordDto {
  @IsEmail({}, { message: 'Enter a valid email address.' })
  email: string;
}

export class ResetPasswordDto {
  @IsString()
  @MinLength(16, { message: 'Invalid reset token.' })
  token: string;

  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters.' })
  @MaxLength(72)
  @Matches(/[a-zA-Z]/, { message: 'Password must contain a letter.' })
  @Matches(/[0-9]/, { message: 'Password must contain a number.' })
  password: string;
}

export class VerifyEmailDto {
  @IsString()
  @MinLength(16, { message: 'Invalid verification token.' })
  token: string;
}

export class ChangePasswordDto {
  @IsString()
  @MinLength(1, { message: 'Current password is required.' })
  currentPassword: string;

  @IsString()
  @MinLength(8, { message: 'New password must be at least 8 characters.' })
  @MaxLength(72)
  @Matches(/[a-zA-Z]/, { message: 'New password must contain a letter.' })
  @Matches(/[0-9]/, { message: 'New password must contain a number.' })
  newPassword: string;
}
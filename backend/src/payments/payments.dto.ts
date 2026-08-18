import { IsBoolean, IsOptional, IsString, MinLength } from 'class-validator';

export class CreatePaymentSessionDto {
  @IsOptional()
  @IsString()
  provider?: string;
}

export class MockConfirmDto {
  @IsString()
  @MinLength(8)
  providerPaymentId: string;

  @IsOptional()
  @IsBoolean()
  success?: boolean;
}

export class RefundDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  reason?: string;
}
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { COURT_STATUS } from '../common/domain.constants';

export class UpdateCourtDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @IsOptional()
  @IsIn(['indoor', 'outdoor'])
  type?: string | null;

  @IsOptional()
  @IsIn(Object.values(COURT_STATUS))
  status?: (typeof COURT_STATUS)[keyof typeof COURT_STATUS];

  @IsOptional()
  @IsArray()
  features?: string[];

  @IsOptional()
  @IsString()
  imageUrl?: string | null;

  @IsOptional()
  @IsNumber()
  @Min(0.5)
  @Max(5)
  priceMultiplier?: number;
}

export class BlockCourtDto {
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Date must be YYYY-MM-DD.' })
  date?: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Start date must be YYYY-MM-DD.' })
  startDate: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'End date must be YYYY-MM-DD.' })
  endDate: string;

  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'Start time must be HH:MM.' })
  startTime: string;

  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'End time must be HH:MM.' })
  endTime: string;

  @IsString()
  @MinLength(3, { message: 'Reason is required.' })
  @MaxLength(300)
  reason: string;
}

export class AdminSettingsDto {
  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1440)
  slotIntervalMinutes?: number;

  @IsOptional()
  @IsNumber()
  @Min(30)
  @Max(240)
  minBookingMinutes?: number;

  @IsOptional()
  @IsNumber()
  @Min(30)
  @Max(480)
  maxBookingMinutes?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(60)
  holdDurationMinutes?: number;

  @IsOptional()
  @IsBoolean()
  requireEmailVerification?: boolean;

  @IsOptional()
  operatingHours?: { openTime: string; closeTime: string };

  @IsOptional()
  cancellationPolicy?: { hoursBeforeStart: number; refundPercent: number; noShowRefundPercent: number };

  @IsOptional()
  venue?: { name: string; tagline: string; phone: string; email: string; address: string; timezone: string };
}
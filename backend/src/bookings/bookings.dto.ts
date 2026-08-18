import {
  IsDateString,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class CreateBookingDto {
  @IsString()
  courtId: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Date must be YYYY-MM-DD.' })
  date: string;

  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'Time must be HH:MM.' })
  time: string;

  @IsInt()
  @Min(30)
  durationMinutes: number;
}

export class AdminCreateBookingDto extends CreateBookingDto {
  @IsOptional()
  @IsString()
  userId?: string | null;

  @IsOptional()
  @ValidateIf((o) => !o.userId)
  @IsEmail({}, { message: 'Customer email is invalid.' })
  customerEmail?: string | null;

  @IsOptional()
  @ValidateIf((o) => !o.userId)
  @IsString()
  @MinLength(1)
  customerName?: string | null;

  @IsOptional()
  @ValidateIf((o) => !o.userId)
  @IsString()
  customerPhone?: string | null;

  @IsOptional()
  @IsIn(['PAID', 'PENDING', 'PROCESSING'])
  paymentStatus?: 'PAID' | 'PENDING' | 'PROCESSING';
}

export class CancelBookingDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class RescheduleBookingDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Date must be YYYY-MM-DD.' })
  date: string;

  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'Time must be HH:MM.' })
  time: string;

  @IsOptional()
  @IsInt()
  @Min(30)
  durationMinutes?: number;
}

export class BookingQueryDto {
  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;

  @IsOptional()
  @IsString()
  courtId?: string;

  @IsOptional()
  @IsString()
  search?: string;
}
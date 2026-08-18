import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { PRICE_RULE_TYPE } from '../common/domain.constants';

export const PRICE_RULE_TYPES = Object.values(PRICE_RULE_TYPE);
export type PriceRuleTypeName = (typeof PRICE_RULE_TYPES)[number];

export class PriceRuleDto {
  @IsString()
  @Min(1)
  @MaxLength(100)
  name: string;

  @IsIn(PRICE_RULE_TYPES)
  ruleType: PriceRuleTypeName;

  @IsNumber()
  @Min(0)
  @Max(999999)
  multiplier: number;

  @ValidateIf((o) => o.ruleType === 'TIME_OF_DAY')
  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'Invalid start time.' })
  startTime?: string;

  @ValidateIf((o) => o.ruleType === 'TIME_OF_DAY')
  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'Invalid end time.' })
  endTime?: string;

  @IsOptional()
  daysOfWeek?: number[];

  @IsOptional()
  @IsInt()
  @Min(1)
  minDurationMinutes?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxDurationMinutes?: number | null;

  @IsOptional()
  @IsString()
  courtId?: string | null;

  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  priority?: number;
}
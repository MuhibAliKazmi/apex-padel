import { Injectable, NotFoundException } from '@nestjs/common';
import { Op } from 'sequelize';
import { PriceRule } from '../database/models/price-rule.model';
import { Court } from '../database/models/court.model';
import { SettingsService } from '../common/services/settings.service';
import { VenueTimeService } from '../common/services/venue-time.service';
import { parseTimeToMinutes } from '../common/utils/time.utils';
import { PRICE_RULE_TYPE, PriceRuleType } from '../common/domain.constants';

export interface PriceInput {
  court: Court;
  startTime: Date;
  endTime: Date;
}

export interface PriceBreakdown {
  basePerHour: number;
  durationMinutes: number;
  baseAmount: number;
  appliedRules: Array<{ name: string; type: PriceRuleType; multiplier: number }>;
  courtMultiplier: number;
  total: number;
}

@Injectable()
export class PricingService {
  constructor(
    private readonly settings: SettingsService,
    private readonly time: VenueTimeService,
  ) {}

  /** Authoritative price. Never trust client-supplied prices. */
  async calculatePrice(input: PriceInput): Promise<{ amount: number; currency: string; breakdown: PriceBreakdown }> {
    const currency = await this.settings.get('currency');
    const rules = await PriceRule.findAll({ where: { active: true } });

    const baseRule = rules.find((r) => r.ruleType === PRICE_RULE_TYPE.BASE_RATE);
    if (!baseRule) {
      throw new NotFoundException('Base rate is not configured. Contact the venue.');
    }
    const basePerHour = Number(baseRule.multiplier);

    const durationMinutes = Math.round((input.endTime.getTime() - input.startTime.getTime()) / 60000);
    const baseAmount = (basePerHour * durationMinutes) / 60;

    const multiplierRules = rules.filter(
      (r) => r.ruleType !== PRICE_RULE_TYPE.BASE_RATE,
    );

    const appliedRules: Array<{ name: string; type: PriceRuleType; multiplier: number }> = [];
    for (const rule of multiplierRules) {
      if (await this.ruleApplies(rule, input, durationMinutes)) {
        appliedRules.push({ name: rule.name, type: rule.ruleType, multiplier: Number(rule.multiplier) });
      }
    }

    const courtMultiplier = Number(input.court.priceMultiplier ?? 1);
    const appliedMultiplier = appliedRules.reduce((acc, r) => acc * r.multiplier, courtMultiplier);

    const total = Math.round(baseAmount * appliedMultiplier);

    return {
      amount: total,
      currency,
      breakdown: {
        basePerHour,
        durationMinutes,
        baseAmount,
        appliedRules,
        courtMultiplier,
        total,
      },
    };
  }

  private async ruleApplies(
    rule: PriceRule,
    input: PriceInput,
    durationMinutes: number,
  ): Promise<boolean> {
    switch (rule.ruleType) {
      case PRICE_RULE_TYPE.TIME_OF_DAY: {
        if (!rule.startTime || !rule.endTime) return false;
        if (rule.daysOfWeek?.length && !rule.daysOfWeek.includes(await this.time.dayOfWeek(input.startTime))) {
          return false;
        }
        const [bookingStart, bookingEnd] = await Promise.all([
          this.time.utcToLocalTimeString(input.startTime).catch(() => ''),
          this.time.utcToLocalTimeString(input.endTime).catch(() => ''),
        ]);
        const parse = (t: string) => {
          const mm = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec(t.replace(/\s+/g, ' '));
          if (!mm) return 0;
          let h = Number(mm[1]) % 12;
          if (mm[3] && mm[3].toUpperCase() === 'PM') h += 12;
          return h * 60 + Number(mm[2]);
        };
        const bStart = parse(bookingStart);
        const bEnd = parse(bookingEnd);
        const rStart = parseTimeToMinutes(rule.startTime);
        const rEnd = parseTimeToMinutes(rule.endTime);
        return bStart < rEnd && rStart < bEnd;
      }
      case PRICE_RULE_TYPE.DAY_OF_WEEK: {
        if (!rule.daysOfWeek?.length) return false;
        const dow = await this.time.dayOfWeek(input.startTime);
        return rule.daysOfWeek.includes(dow);
      }
      case PRICE_RULE_TYPE.DURATION: {
        const minOk = rule.minDurationMinutes === null || durationMinutes >= rule.minDurationMinutes;
        const maxOk = rule.maxDurationMinutes === null || durationMinutes <= rule.maxDurationMinutes;
        return minOk && maxOk;
      }
      case PRICE_RULE_TYPE.COURT_MULTIPLIER: {
        return rule.courtId === input.court.id;
      }
      default:
        return false;
    }
  }
}
import { Injectable } from '@nestjs/common';
import { PriceRule } from '../database/models/price-rule.model';
import { SettingsService } from '../common/services/settings.service';
import { PRICE_RULE_TYPE } from '../common/domain.constants';

@Injectable()
export class PricingPublicService {
  constructor(private readonly settings: SettingsService) {}

  /** Public overview used by the pricing page — human-readable, no internal IDs needed. */
  async overview() {
    const [currency, rules, minDuration, maxDuration] = await Promise.all([
      this.settings.get('currency'),
      PriceRule.findAll({ where: { active: true }, order: [['priority', 'ASC']] }),
      this.settings.get('minBookingMinutes'),
      this.settings.get('maxBookingMinutes'),
    ]);

    return {
      currency,
      minBookingMinutes: minDuration,
      maxBookingMinutes: maxDuration,
      rules: rules.map((r: PriceRule) => ({
        name: r.name,
        type: r.ruleType,
        multiplier: Number(r.multiplier),
      })),
      hasBaseRate: rules.some((r) => r.ruleType === PRICE_RULE_TYPE.BASE_RATE),
    };
  }
}
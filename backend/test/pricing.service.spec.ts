import { createTestApp, TestApp } from './test-app';
import { PricingService } from '../src/pricing/pricing.service';
import { Court } from '../src/database/models/court.model';
import { PriceRule } from '../src/database/models/price-rule.model';
import { PRICE_RULE_TYPE } from '../src/common/domain.constants';
import { VenueTimeService } from '../src/common/services/venue-time.service';

describe('PricingService', () => {
  let test: TestApp;
  let pricing: PricingService;
  let time: VenueTimeService;

  beforeAll(async () => {
    test = await createTestApp();
    pricing = test.app.get(PricingService);
    time = test.app.get(VenueTimeService);
  });

  afterAll(async () => {
    await test.app.close();
  });

  async function priceAt(dateStr: string, timeStr: string, durationMinutes: number, courtName = 'Court 1') {
    const court = (await Court.findOne({ where: { name: courtName } })) as Court;
    const startUtc = await time.localDateToUtc(dateStr, timeStr);
    return pricing.calculatePrice({
      court,
      startTime: startUtc,
      endTime: new Date(startUtc.getTime() + durationMinutes * 60000),
    });
  }

  it('charges the base rate off-peak on a weekday', async () => {
    const res = await priceAt('2026-08-19', '10:00', 60);
    expect(res.amount).toBe(1500);
    expect(res.currency).toBe('PKR');
  });

  it('applies the weekday peak multiplier 17:00–22:00', async () => {
    const res = await priceAt('2026-08-19', '18:00', 60);
    expect(res.amount).toBe(Math.round(1500 * 1.25));
  });

  it('applies the weekend multiplier', async () => {
    // 2026-08-22 is a Saturday
    const res = await priceAt('2026-08-22', '10:00', 60);
    expect(res.amount).toBe(Math.round(1500 * 1.15));
  });

  it('applies duration discount for 120-minute sessions', async () => {
    const res = await priceAt('2026-08-19', '10:00', 120);
    expect(res.amount).toBe(Math.round((1500 * 2) * 0.95));
  });

  it('applies court price multiplier', async () => {
    const court = (await Court.findOne({ where: { name: 'Court 2' } })) as Court;
    court.priceMultiplier = 1.5;
    await court.save();
    const res = await priceAt('2026-08-19', '10:00', 60, 'Court 2');
    expect(res.amount).toBe(Math.round(1500 * 1.5));
  });

  it('stacks multipliers multiplicatively', async () => {
    // Saturday 18:00 (weekend ×1.15, peak ×1.25 on weekday-only rule — should NOT stack on Sat)
    const satPeak = await priceAt('2026-08-22', '18:00', 60);
    expect(satPeak.amount).toBe(Math.round(1500 * 1.15));
  });

  it('honours disabled rules', async () => {
    const rule = (await PriceRule.findOne({
      where: { ruleType: PRICE_RULE_TYPE.DAY_OF_WEEK },
    })) as PriceRule;
    rule.active = false;
    await rule.save();
    const res = await priceAt('2026-08-22', '10:00', 60);
    expect(res.amount).toBe(1500);
    rule.active = true;
    await rule.save();
  });
});
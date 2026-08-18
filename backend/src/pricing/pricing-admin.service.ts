import { Injectable, NotFoundException } from '@nestjs/common';
import { PriceRule } from '../database/models/price-rule.model';
import { PricingService } from './pricing.service';
import { PriceRuleDto } from './pricing.dto';

@Injectable()
export class PricingAdminService {
  constructor(private readonly pricing: PricingService) {}

  async listRules(): Promise<PriceRule[]> {
    return PriceRule.findAll({ order: [['priority', 'ASC']] });
  }

  async createRule(dto: PriceRuleDto): Promise<PriceRule> {
    return PriceRule.create({
      name: dto.name,
      ruleType: dto.ruleType,
      multiplier: dto.multiplier,
      startTime: dto.startTime ?? null,
      endTime: dto.endTime ?? null,
      daysOfWeek: dto.daysOfWeek ?? null,
      minDurationMinutes: dto.minDurationMinutes ?? null,
      maxDurationMinutes: dto.maxDurationMinutes ?? null,
      courtId: dto.courtId ?? null,
      active: dto.active ?? true,
      priority: dto.priority ?? 100,
    });
  }

  async updateRule(id: string, dto: Partial<PriceRuleDto>): Promise<PriceRule> {
    const rule = await PriceRule.findByPk(id);
    if (!rule) throw new NotFoundException('Price rule not found.');
    if (dto.name !== undefined) rule.name = dto.name;
    if (dto.multiplier !== undefined) rule.multiplier = dto.multiplier;
    if (dto.ruleType !== undefined) rule.ruleType = dto.ruleType;
    if (dto.startTime !== undefined) rule.startTime = dto.startTime ?? null;
    if (dto.endTime !== undefined) rule.endTime = dto.endTime ?? null;
    if (dto.daysOfWeek !== undefined) rule.daysOfWeek = dto.daysOfWeek ?? null;
    if (dto.minDurationMinutes !== undefined) rule.minDurationMinutes = dto.minDurationMinutes ?? null;
    if (dto.maxDurationMinutes !== undefined) rule.maxDurationMinutes = dto.maxDurationMinutes ?? null;
    if (dto.courtId !== undefined) rule.courtId = dto.courtId ?? null;
    if (dto.active !== undefined) rule.active = dto.active;
    if (dto.priority !== undefined) rule.priority = dto.priority;
    await rule.save();
    return rule;
  }

  async deleteRule(id: string): Promise<void> {
    const count = await PriceRule.destroy({ where: { id } });
    if (!count) throw new NotFoundException('Price rule not found.');
  }
}
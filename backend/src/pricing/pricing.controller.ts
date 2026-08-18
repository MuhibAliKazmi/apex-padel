import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { PricingService } from './pricing.service';
import { PricingAdminService } from './pricing-admin.service';
import { PricingPublicService } from './pricing-public.service';
import { PriceRuleDto } from './pricing.dto';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ROLES } from '../common/domain.constants';

@Controller('pricing')
export class PricingController {
  constructor(
    private readonly pricing: PricingService,
    private readonly admin: PricingAdminService,
    private readonly pub: PricingPublicService,
  ) {}

  @Public()
  @Get('overview')
  overview() {
    return this.pub.overview();
  }

  @Roles(ROLES.SUPER_ADMIN, ROLES.STAFF)
  @Get('rules')
  listRules() {
    return this.admin.listRules().then((rules) => rules.map((r) => r.toJson()));
  }

  @Roles(ROLES.SUPER_ADMIN, ROLES.STAFF)
  @Post('rules')
  createRule(@Body() dto: PriceRuleDto) {
    return this.admin.createRule(dto).then((r) => r.toJson());
  }

  @Roles(ROLES.SUPER_ADMIN, ROLES.STAFF)
  @Patch('rules/:id')
  updateRule(@Param('id') id: string, @Body() dto: Partial<PriceRuleDto>) {
    return this.admin.updateRule(id, dto).then((r) => r.toJson());
  }

  @Roles(ROLES.SUPER_ADMIN, ROLES.STAFF)
  @Delete('rules/:id')
  deleteRule(@Param('id') id: string) {
    return this.admin.deleteRule(id).then(() => ({ deleted: true }));
  }
}
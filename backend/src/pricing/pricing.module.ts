import { Module } from '@nestjs/common';
import { PricingService } from './pricing.service';
import { PricingAdminService } from './pricing-admin.service';
import { PricingPublicService } from './pricing-public.service';
import { PricingController } from './pricing.controller';

@Module({
  controllers: [PricingController],
  providers: [PricingService, PricingAdminService, PricingPublicService],
  exports: [PricingService],
})
export class PricingModule {}
import { Module } from '@nestjs/common';
import { OverviewService } from './overview.service';
import { AdminController } from './admin.controller';
import { OverviewController } from './overview.controller';
import { AvailabilityModule } from '../availability/availability.module';
import { PricingModule } from '../pricing/pricing.module';

@Module({
  imports: [AvailabilityModule, PricingModule],
  controllers: [AdminController, OverviewController],
  providers: [OverviewService],
})
export class AdminModule {}
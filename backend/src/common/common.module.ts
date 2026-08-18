import { Global, Module } from '@nestjs/common';
import { SettingsService } from './services/settings.service';
import { VenueTimeService } from './services/venue-time.service';
import { AuditService } from './services/audit.service';

@Global()
@Module({
  providers: [SettingsService, VenueTimeService, AuditService],
  exports: [SettingsService, VenueTimeService, AuditService],
})
export class CommonModule {}
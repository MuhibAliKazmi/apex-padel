import { Controller, Get } from '@nestjs/common';
import { Public } from './common/decorators/public.decorator';
import { SettingsService } from './common/services/settings.service';

@Controller()
export class AppController {
  constructor(private readonly settings: SettingsService) {}

  @Public()
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: 'apex-padel-api',
      time: new Date().toISOString(),
    };
  }

  /** Public venue card: hours, contact and address as configured by the club. */
  @Public()
  @Get('venue')
  async venue() {
    const [venue, operatingHours] = await Promise.all([
      this.settings.get('venue'),
      this.settings.get('operatingHours'),
    ]);
    return {
      name: venue.name,
      tagline: venue.tagline,
      phone: venue.phone,
      email: venue.email,
      address: venue.address,
      timezone: venue.timezone,
      operatingHours,
    };
  }
}
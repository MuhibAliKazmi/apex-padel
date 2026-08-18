import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { AvailabilityService } from './availability.service';
import { Public } from '../common/decorators/public.decorator';

@Controller('availability')
export class AvailabilityController {
  constructor(private readonly service: AvailabilityService) {}

  @Public()
  @Get()
  availability(
    @Query('date') date: string,
    @Query('durationMinutes', ParseIntPipe) durationMinutes: number,
    @Query('courtId') courtId?: string,
  ) {
    return this.service.getAvailability(date, durationMinutes, courtId);
  }
}
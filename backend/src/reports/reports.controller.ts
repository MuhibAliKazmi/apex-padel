import { Controller, Get, Query } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { Roles } from '../common/decorators/roles.decorator';
import { ROLES } from '../common/domain.constants';
import { Matches } from 'class-validator';

class DateRangeQuery {
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Start date must be YYYY-MM-DD.' })
  start?: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'End date must be YYYY-MM-DD.' })
  end?: string;
}

@Roles(ROLES.SUPER_ADMIN, ROLES.STAFF)
@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('revenue')
  revenue() {
    return this.reports.revenueReport();
  }

  @Get('bookings')
  bookings() {
    return this.reports.bookingsReport();
  }

  @Get('utilization')
  utilization(@Query() query: DateRangeQuery) {
    const end = query.end ?? new Date().toISOString().slice(0, 10);
    const start = query.start ?? end;
    return this.reports.utilizationReport(start, end);
  }

  @Get('popular-slots')
  popularSlots(@Query('days') days?: string) {
    const count = Math.min(Math.max(Number(days) || 30, 1), 90);
    return this.reports.popularSlots(count);
  }

  @Get('payment-issues')
  paymentIssues() {
    return this.reports.paymentIssues();
  }
}
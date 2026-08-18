import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { BookingService } from './booking.service';
import { CurrentUser, AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import {
  AdminCreateBookingDto,
  BookingQueryDto,
  CancelBookingDto,
  CreateBookingDto,
  RescheduleBookingDto,
} from './bookings.dto';
import { ROLES } from '../common/domain.constants';
import { parsePagination } from '../common/utils/pagination.utils';
import { AuditService } from '../common/services/audit.service';
import { AUDIT_ACTION } from '../common/domain.constants';

@Controller('bookings')
export class BookingsController {
  constructor(
    private readonly bookings: BookingService,
    private readonly audit: AuditService,
  ) {}

  @Post()
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body() dto: CreateBookingDto,
  ) {
    return this.bookings.createCustomerBooking(
      { id: user.id, role: user.role },
      dto,
      idempotencyKey,
    );
  }

  @Get('mine')
  mine(@CurrentUser() user: AuthenticatedUser, @Query('scope') scope?: string) {
    const valid = scope === 'upcoming' || scope === 'past' ? scope : 'all';
    return this.bookings.listForCustomer(user.id, valid);
  }

  @Roles(ROLES.SUPER_ADMIN, ROLES.STAFF)
  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() filters: BookingQueryDto,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    void user;
    const pagination = parsePagination(page, pageSize);
    return this.bookings.listAll({ id: user.id, role: user.role }, filters, pagination);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.bookings.getBooking({ id: user.id, role: user.role }, id);
  }

  @Post(':id/cancel')
  async cancel(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: CancelBookingDto,
  ) {
    const booking = await this.bookings.cancelBooking(
      { id: user.id, role: user.role },
      id,
      dto.reason,
    );
    const isStaff = user.role === 'SUPER_ADMIN' || user.role === 'STAFF';
    if (isStaff) {
      await this.audit.log(AUDIT_ACTION.BOOKING_CANCELLED, { actorId: user.id, actorRole: user.role }, { type: 'booking', id }, { reason: dto.reason ?? null });
    }
    return booking;
  }

  @Post(':id/reschedule')
  reschedule(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: RescheduleBookingDto,
  ) {
    return this.bookings.rescheduleBooking({ id: user.id, role: user.role }, id, dto);
  }
}

@Controller('admin/bookings')
export class AdminBookingsController {
  constructor(
    private readonly bookings: BookingService,
    private readonly audit: AuditService,
  ) {}

  @Roles(ROLES.SUPER_ADMIN, ROLES.STAFF)
  @Post()
  async create(@CurrentUser() user: AuthenticatedUser, @Body() dto: AdminCreateBookingDto) {
    const booking = await this.bookings.createAdminBooking(
      { id: user.id, role: user.role },
      dto,
    );
    await this.audit.log(
      AUDIT_ACTION.BOOKING_CREATED,
      { actorId: user.id, actorRole: user.role },
      { type: 'booking', id: booking.id },
      { source: 'manual', paymentStatus: dto.paymentStatus ?? null },
    );
    return booking;
  }
}
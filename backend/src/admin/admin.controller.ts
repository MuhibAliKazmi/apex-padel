import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Court } from '../database/models/court.model';
import { CourtBlock } from '../database/models/court-block.model';
import { User } from '../database/models/user.model';
import { UpdateCourtDto, BlockCourtDto } from './admin.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser, AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { ROLES, AUDIT_ACTION, COURT_STATUS } from '../common/domain.constants';
import { parsePagination } from '../common/utils/pagination.utils';
import { Op } from 'sequelize';
import { CourtBlockCreationAttributes } from '../database/models/court-block.model';
import { AuditService } from '../common/services/audit.service';
import { SettingsService } from '../common/services/settings.service';
import { VenueTimeService } from '../common/services/venue-time.service';
import { AvailabilityService } from '../availability/availability.service';
import { parseTimeToMinutes } from '../common/utils/time.utils';

@Roles(ROLES.SUPER_ADMIN, ROLES.STAFF)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly audit: AuditService,
    private readonly settings: SettingsService,
    private readonly time: VenueTimeService,
    private readonly availability: AvailabilityService,
  ) {}

  // ── Courts ───────────────────────────────────────────────────────────────

  @Patch('courts/:id')
  async updateCourt(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateCourtDto,
  ) {
    const court = await Court.findByPk(id);
    if (!court) throw new NotFoundException('Court not found.');
    if (dto.name !== undefined) court.name = dto.name;
    if (dto.description !== undefined) court.description = dto.description;
    if (dto.type !== undefined) court.type = dto.type;
    if (dto.status !== undefined) court.status = dto.status;
    if (dto.features !== undefined) court.features = dto.features;
    if (dto.imageUrl !== undefined) court.imageUrl = dto.imageUrl;
    if (dto.priceMultiplier !== undefined) court.priceMultiplier = dto.priceMultiplier;
    await court.save();

    await this.audit.log(
      AUDIT_ACTION.COURT_UPDATED,
      { actorId: user.id, actorRole: user.role },
      { type: 'court', id: court.id },
      { name: court.name, status: court.status },
    );
    return { court: court.toJson() };
  }

  @Get('courts')
  async listCourts() {
    const courts = await Court.findAll({ order: [['sortOrder', 'ASC']] });
    const blocks = await CourtBlock.findAll({ order: [['startsAt', 'DESC']], limit: 500 });
    return {
      courts: courts.map((c) => c.toJson()),
      blocks: blocks.map((b) => b.toJson()),
    };
  }

  @Post('courts/:id/block')
  async blockCourt(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: BlockCourtDto,
  ) {
    const court = await Court.findByPk(id);
    if (!court) throw new NotFoundException('Court not found.');

    const settings = await this.settings.getSettings();
    const open = parseTimeToMinutes(settings.operatingHours.openTime);
    const close = parseTimeToMinutes(settings.operatingHours.closeTime);

    const events: CourtBlockCreationAttributes[] = [];
    let cursor = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);
    while (cursor.getTime() <= endDate.getTime()) {
      const dateStr = cursor.toISOString().slice(0, 10);
      const blockStart = await this.time.localDateToUtc(dateStr, dto.startTime);
      const blockEnd = await this.time.localDateToUtc(dateStr, dto.endTime);
      if (dto.startTime === '00:00' && dto.endTime === '00:00') {
        throw new BadRequestException('End time cannot equal start time.');
      }
      if (parseTimeToMinutes(dto.startTime) < open || parseTimeToMinutes(dto.endTime) > close) {
        throw new BadRequestException(
          `Blocks must fall inside court hours (${settings.operatingHours.openTime}–${settings.operatingHours.closeTime}).`,
        );
      }
      events.push({ courtId: court.id, startsAt: blockStart, endsAt: blockEnd, createdBy: user.id, reason: dto.reason });
      cursor = new Date(cursor.getTime() + 86_400_000);
    }

    await CourtBlock.bulkCreate(events);

    await this.audit.log(
      AUDIT_ACTION.COURT_BLOCKED,
      { actorId: user.id, actorRole: user.role },
      { type: 'court', id: court.id },
      { reason: dto.reason, startDate: dto.startDate, endDate: dto.endDate, startTime: dto.startTime, endTime: dto.endTime },
    );

    return { blocked: events.length, court: court.toJson() };
  }

  @Delete('blocks/:id')
  async removeBlock(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    const block = await CourtBlock.findByPk(id);
    if (!block) throw new NotFoundException('Block not found.');
    const { courtId, reason } = block;
    await block.destroy();
    await this.audit.log(
      AUDIT_ACTION.COURT_BLOCK_REMOVED,
      { actorId: user.id, actorRole: user.role },
      { type: 'court_block', id },
      { courtId, reason },
    );
    return { removed: true };
  }

  // ── Customers ────────────────────────────────────────────────────────────

  @Get('customers')
  async listCustomers(
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const pagination = parsePagination(page, pageSize);
    const where: Record<string | symbol, unknown> = { role: { [Op.ne]: 'SUPER_ADMIN' } };
    if (search) {
      where[Op.or] = [
        { firstName: { [Op.like]: `%${search}%` } },
        { lastName: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
        { phone: { [Op.like]: `%${search}%` } },
      ];
    }
    const { count, rows } = await User.findAndCountAll({
      where,
      attributes: { exclude: ['passwordHash'] },
      order: [['createdAt', 'DESC']],
      limit: pagination.pageSize,
      offset: pagination.offset,
    });
    return {
      items: rows.map((u) => u.toPublicJson()),
      total: count,
      page: pagination.page,
      pageSize: pagination.pageSize,
      totalPages: Math.ceil(count / pagination.pageSize),
    };
  }

  @Get('customers/:id')
  async customerDetail(@Param('id') id: string) {
    const user = await User.findByPk(id);
    if (!user) throw new NotFoundException('Customer not found.');
    return {
      user: user.toPublicJson(),
      bookings: await user.$count('bookings'),
    };
  }

  @Patch('customers/:id')
  async updateCustomer(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: { isActive?: boolean; role?: string; emailVerified?: boolean; firstName?: string; lastName?: string; phone?: string },
  ) {
    const target = await User.findByPk(id);
    if (!target) throw new NotFoundException('Customer not found.');
    if (target.id === user.id && body.role && body.role !== target.role) {
      throw new ForbiddenException('You cannot change your own role.');
    }

    if (body.isActive !== undefined) target.isActive = body.isActive;
    if (body.role !== undefined) {
      if (!['CUSTOMER', 'STAFF', 'SUPER_ADMIN'].includes(body.role)) {
        throw new BadRequestException('Invalid role.');
      }
      target.role = body.role as User['role'];
    }
    if (body.emailVerified !== undefined) {
      target.emailVerifiedAt = body.emailVerified ? new Date() : null;
    }
    if (body.firstName !== undefined) target.firstName = body.firstName;
    if (body.lastName !== undefined) target.lastName = body.lastName;
    if (body.phone !== undefined) target.phone = body.phone;
    await target.save();

    await this.audit.log(
      AUDIT_ACTION.USER_ROLE_CHANGED,
      { actorId: user.id, actorRole: user.role },
      { type: 'user', id: target.id },
      { role: target.role, isActive: target.isActive },
    );
    return { user: target.toPublicJson() };
  }

  // ── Settings ─────────────────────────────────────────────────────────────

  @Get('settings')
  async getSettings() {
    const settings = await this.settings.getSettings();
    return { settings };
  }

  @Patch('settings')
  async updateSettings(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: Record<string, unknown>,
  ) {
    if (dto.operatingHours) {
      const oh = dto.operatingHours as { openTime?: string; closeTime?: string };
      if (!oh.openTime || !oh.closeTime) {
        throw new BadRequestException('Operating hours need openTime and closeTime.');
      }
      this.settings.set('operatingHours', { openTime: oh.openTime, closeTime: oh.closeTime });
    }
    if (dto.currency) this.settings.set('currency', dto.currency);
    if (dto.slotIntervalMinutes !== undefined) this.settings.set('slotIntervalMinutes', dto.slotIntervalMinutes);
    if (dto.minBookingMinutes !== undefined) this.settings.set('minBookingMinutes', dto.minBookingMinutes);
    if (dto.maxBookingMinutes !== undefined) this.settings.set('maxBookingMinutes', dto.maxBookingMinutes);
    if (dto.holdDurationMinutes !== undefined) this.settings.set('holdDurationMinutes', dto.holdDurationMinutes);
    if (dto.cancellationPolicy) this.settings.set('cancellationPolicy', dto.cancellationPolicy);
    if (dto.venue) this.settings.set('venue', dto.venue);

    await this.audit.log(
      AUDIT_ACTION.SETTINGS_UPDATED,
      { actorId: user.id, actorRole: user.role },
      null,
      { keys: Object.keys(dto) },
    );

    return { settings: await this.settings.getSettings() };
  }

  // ── Audit log ────────────────────────────────────────────────────────────

  @Get('audit-log')
  async auditLog(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('action') action?: string,
  ) {
    const pagination = parsePagination(page, pageSize);
    const where: Record<string | symbol, unknown> = {};
    if (action) where.action = action;
    const { AuditLog } = await import('../database/models/audit-log.model');
    const { count, rows } = await AuditLog.findAndCountAll({
      where,
      order: [['createdAt', 'DESC']],
      limit: pagination.pageSize,
      offset: pagination.offset,
    });
    return {
      items: rows.map((r) => ({
        id: r.id,
        actorId: r.actorId,
        actorRole: r.actorRole,
        action: r.action,
        entityType: r.entityType,
        entityId: r.entityId,
        details: r.details,
        ip: r.ip,
        createdAt: r.createdAt,
      })),
      total: count,
      page: pagination.page,
      pageSize: pagination.pageSize,
      totalPages: Math.ceil(count / pagination.pageSize),
    };
  }

  // ── Schedule (calendar for admin) ────────────────────────────────────────

  @Get('schedule')
  schedule(@Query('date') date: string, @Query('courtId') courtId?: string) {
    return this.availability.getSchedule(date, courtId);
  }
}
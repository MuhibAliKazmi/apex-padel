import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  RawBodyRequest,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { PaymentService } from './payment.service';
import { MockPaymentProvider } from './providers/mock-payment.provider';
import { CurrentUser, AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { CreatePaymentSessionDto, MockConfirmDto, RefundDto } from './payments.dto';
import { ROLES } from '../common/domain.constants';

@Controller('payments')
export class PaymentsController {
  constructor(
    private readonly paymentService: PaymentService,
    private readonly mockProvider: MockPaymentProvider,
  ) {}

  @Post(':bookingId/session')
  createSession(
    @CurrentUser() user: AuthenticatedUser,
    @Param('bookingId') bookingId: string,
    @Body() _dto: CreatePaymentSessionDto,
  ) {
    return this.paymentService.createPaymentSession(user.id, bookingId);
  }

  /**
   * Demo provider "redirect back". Signs the event exactly like a real webhook
   * and feeds it through the verified webhook pipeline.
   */
  @Post('mock/confirm')
  async mockConfirm(@Body() dto: MockConfirmDto) {
    const event = this.mockProvider.buildSignedEvent({
      eventId: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
      type: dto.success !== false ? 'succeeded' : 'failed',
      providerPaymentId: dto.providerPaymentId,
    });
    return this.paymentService.verifyAndApplyWebhook('MOCK', event.body, event.signature);
  }

  @Public()
  @Post('webhook/mock')
  @HttpCode(HttpStatus.OK)
  mockWebhook(
    @Req() request: RawBodyRequest<Request>,
    @Headers('x-apex-signature') signature: string | undefined,
    @Body('provider') provider?: string,
  ) {
    const raw = typeof request.rawBody === 'string' ? request.rawBody : JSON.stringify(request.body ?? {});
    void provider;
    return this.paymentService.verifyAndApplyWebhook('MOCK', raw, signature);
  }

  @Public()
  @Post('webhook/:provider')
  @HttpCode(HttpStatus.OK)
  webhook(
    @Param('provider') providerName: string,
    @Req() request: RawBodyRequest<Request>,
    @Headers('x-apex-signature') signature: string | undefined,
  ) {
    const raw = typeof request.rawBody === 'string' ? request.rawBody : JSON.stringify(request.body ?? {});
    return this.paymentService.verifyAndApplyWebhook(providerName, raw, signature);
  }

  @Roles(ROLES.SUPER_ADMIN, ROLES.STAFF)
  @Post(':bookingId/mark-paid')
  async recordCashPayment(@Param('bookingId') bookingId: string) {
    const payment = await this.paymentService.recordCashPayment(bookingId);
    return { payment: payment.toJson() };
  }

  @Roles(ROLES.SUPER_ADMIN, ROLES.STAFF)
  @Post(':bookingId/refund')
  async refund(@Param('bookingId') bookingId: string, @Body() _dto: RefundDto) {
    const payment = await this.paymentService.refundForBooking(bookingId);
    if (!payment) {
      throw new BadRequestException('No refundable payment found for this booking.');
    }
    return { payment: payment.toJson() };
  }
}
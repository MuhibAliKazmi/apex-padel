import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomUUID } from 'crypto';
import {
  PaymentProvider,
  ProviderCreateResult,
  ProviderPaymentEvent,
} from '../payment-provider.interface';
import { PAYMENT_PROVIDER } from '../../common/domain.constants';

/**
 * Development/demo provider. Simulates a real gateway's lifecycle:
 * session creation, signed webhook events, and refunds. In production the
 * STRIPE provider (or another) would replace it without touching business logic.
 */
@Injectable()
export class MockPaymentProvider implements PaymentProvider {
  readonly name = PAYMENT_PROVIDER.MOCK;

  constructor(private readonly config: ConfigService) {}

  async createPayment(input: {
    amount: number;
    currency: string;
    bookingReference: string;
  }): Promise<ProviderCreateResult> {
    return {
      providerPaymentId: `mock_pay_${randomUUID().replace(/-/g, '').slice(0, 18)}`,
      clientToken: null,
    };
  }

  verifySignature(rawBody: string, signature: string | undefined): boolean {
    if (!signature) return false;
    const secret = this.config.get<string>('PAYMENT_WEBHOOK_SECRET') ?? '';
    const expected = createHmac('sha256', secret)
      .update(rawBody)
      .digest('hex');
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(signature, 'utf8');
    if (a.length !== b.length) return false;
    return a.toString('hex') === b.toString('hex') ||
      timingSafeEqual(a, b);
  }

  parseEvent(rawBody: string): ProviderPaymentEvent {
    try {
      const parsed = JSON.parse(rawBody) as {
        eventId?: string;
        type?: string;
        providerPaymentId?: string;
      };
      if (!parsed.eventId || !parsed.type || !parsed.providerPaymentId) {
        throw new Error('Missing event fields');
      }
      if (parsed.type !== 'payment.succeeded' && parsed.type !== 'payment.failed') {
        throw new Error('Unknown event type');
      }
      return {
        eventId: parsed.eventId,
        type: parsed.type === 'payment.succeeded' ? 'succeeded' : 'failed',
        providerPaymentId: parsed.providerPaymentId,
      };
    } catch (err) {
      throw new BadRequestException(`Malformed payment event: ${(err as Error).message}`);
    }
  }

  async refund(providerPaymentId: string): Promise<void> {
    void providerPaymentId;
    // Simulated — a real provider would call its refund API here.
  }

  /** Build a signed webhook event (used by the mock provider + demo flow). */
  buildSignedEvent(input: { eventId: string; type: 'succeeded' | 'failed'; providerPaymentId: string }): {
    body: string;
    signature: string;
  } {
    const body = JSON.stringify({
      eventId: input.eventId,
      type: input.type === 'succeeded' ? 'payment.succeeded' : 'payment.failed',
      providerPaymentId: input.providerPaymentId,
    });
    const secret = this.config.get<string>('PAYMENT_WEBHOOK_SECRET') ?? '';
    const signature = createHmac('sha256', secret).update(body).digest('hex');
    return { body, signature };
  }
}

function timingSafeEqual(a: Buffer, b: Buffer): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
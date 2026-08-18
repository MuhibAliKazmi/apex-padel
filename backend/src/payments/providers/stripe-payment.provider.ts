import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import {
  PaymentProvider,
  ProviderCreateResult,
  ProviderPaymentEvent,
} from '../payment-provider.interface';
import { PAYMENT_PROVIDER } from '../../common/domain.constants';

/**
 * Real gateway integration point. Enabled when STRIPE_SECRET_KEY is present;
 * until then it fails loudly rather than pretending to work.
 */
@Injectable()
export class StripePaymentProvider implements PaymentProvider {
  readonly name = PAYMENT_PROVIDER.STRIPE;

  constructor(private readonly enabled: boolean) {}

  private assertEnabled(): void {
    if (!this.enabled) {
      throw new ServiceUnavailableException(
        'Card payments are not enabled at this venue yet. Please pay at the front desk.',
      );
    }
  }

  async createPayment(input: {
    amount: number;
    currency: string;
    bookingReference: string;
  }): Promise<ProviderCreateResult> {
    this.assertEnabled();
    void input;
    throw new ServiceUnavailableException('Stripe integration requires a server key.');
  }

  verifySignature(_rawBody: string, _signature: string | undefined): boolean {
    this.assertEnabled();
    return false;
  }

  parseEvent(_rawBody: string): ProviderPaymentEvent {
    this.assertEnabled();
    throw new ServiceUnavailableException('Stripe integration requires a server key.');
  }

  async refund(_providerPaymentId: string): Promise<void> {
    this.assertEnabled();
  }
}
import { PaymentProviderName } from '../common/domain.constants';

export interface ProviderCreateResult {
  providerPaymentId: string;
  /** Optional client-side token/secret a real gateway returns. */
  clientToken?: string | null;
}

export interface ProviderPaymentEvent {
  eventId: string;
  type: 'succeeded' | 'failed';
  providerPaymentId: string;
}

/**
 * Abstraction over payment gateways. The booking/business layer depends on
 * this interface only (Dependency Inversion) — swapping providers must not
 * require changes to booking logic.
 */
export interface PaymentProvider {
  readonly name: PaymentProviderName;
  createPayment(input: {
    amount: number;
    currency: string;
    bookingReference: string;
  }): Promise<ProviderCreateResult>;
  /** Verify an incoming webhook's signature against the raw body. */
  verifySignature(rawBody: string, signature: string | undefined): boolean;
  /** Parse and normalize a provider webhook into a domain event. */
  parseEvent(rawBody: string): ProviderPaymentEvent;
  refund(providerPaymentId: string): Promise<void>;
}
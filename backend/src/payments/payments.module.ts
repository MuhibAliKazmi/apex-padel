import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PaymentService } from './payment.service';
import { PaymentsController } from './payments.controller';
import { MockPaymentProvider } from './providers/mock-payment.provider';
import { StripePaymentProvider } from './providers/stripe-payment.provider';

@Module({
  controllers: [PaymentsController],
  providers: [
    PaymentService,
    MockPaymentProvider,
    {
      provide: StripePaymentProvider,
      useFactory: (config: ConfigService) => {
        return new StripePaymentProvider(Boolean(config.get<string>('STRIPE_SECRET_KEY')));
      },
      inject: [ConfigService],
    },
  ],
  exports: [PaymentService],
})
export class PaymentsModule {}
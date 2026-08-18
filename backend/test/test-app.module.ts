import { Module } from '@nestjs/common';
import { CommonModule } from '../src/common/common.module';
import { AuthModule } from '../src/auth/auth.module';
import { UsersModule } from '../src/users/users.module';
import { CourtsModule } from '../src/courts/courts.module';
import { AvailabilityModule } from '../src/availability/availability.module';
import { BookingsModule } from '../src/bookings/bookings.module';
import { PaymentsModule } from '../src/payments/payments.module';
import { PricingModule } from '../src/pricing/pricing.module';
import { NotificationsModule } from '../src/notifications/notifications.module';
import { ReportsModule } from '../src/reports/reports.module';
import { AdminModule } from '../src/admin/admin.module';
import { AppController } from '../src/app.controller';

/**
 * Test app module: same feature wiring as AppModule but without the real
 * DatabaseModule — the test harness supplies the SEQUELIZE provider.
 */
@Module({
  imports: [
    CommonModule,
    AuthModule,
    UsersModule,
    CourtsModule,
    AvailabilityModule,
    BookingsModule,
    PaymentsModule,
    PricingModule,
    NotificationsModule,
    ReportsModule,
    AdminModule,
  ],
  controllers: [AppController],
})
export class TestAppModule {}

export const TEST_APP_MODULE = TestAppModule;
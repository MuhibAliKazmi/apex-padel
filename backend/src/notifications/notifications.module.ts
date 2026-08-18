import { Module } from '@nestjs/common';
import { NotificationService } from './notification.service';
import { EmailChannel } from './channels/email.channel';
import { EmailTemplates } from './email-templates.service';
import { BookingReminderService } from './booking-reminder.service';

@Module({
  providers: [NotificationService, EmailChannel, EmailTemplates, BookingReminderService],
  exports: [NotificationService],
})
export class NotificationsModule {}
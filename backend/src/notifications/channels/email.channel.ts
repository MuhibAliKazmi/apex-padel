import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { NotificationChannel, NotificationMessage } from '../notification-channel.interface';

/**
 * Email channel. Uses SMTP when configured; otherwise logs the email to the
 * console (development) so the full notification flow still runs.
 */
@Injectable()
export class EmailChannel implements NotificationChannel {
  readonly name = 'EMAIL';
  private readonly logger = new Logger(EmailChannel.name);
  private readonly transporter: Transporter | null;
  private readonly from: string;

  constructor(private readonly config: ConfigService) {
    const host = this.config.get<string>('SMTP_HOST');
    this.from = this.config.get<string>('EMAIL_FROM') ?? 'Apex Padel <no-reply@apexpadel.example>';
    if (host) {
      this.transporter = nodemailer.createTransport({
        host,
        port: Number(this.config.get<string>('SMTP_PORT') ?? 587),
        secure: this.config.get<string>('SMTP_PORT') === '465',
        auth: {
          user: this.config.get<string>('SMTP_USER') ?? '',
          pass: this.config.get<string>('SMTP_PASS') ?? '',
        },
      });
    } else {
      this.transporter = null;
    }
  }

  async send(message: NotificationMessage): Promise<void> {
    if (!this.transporter) {
      this.logger.log(`[email:dev] to=${message.to} subject="${message.subject}"`);
      this.logger.debug(message.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 500));
      return;
    }
    await this.transporter.sendMail({
      from: this.from,
      to: message.to,
      subject: message.subject,
      html: message.html,
      text: message.text,
    });
  }
}
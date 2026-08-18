export interface NotificationMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface NotificationChannel {
  readonly name: string;
  send(message: NotificationMessage): Promise<void>;
}
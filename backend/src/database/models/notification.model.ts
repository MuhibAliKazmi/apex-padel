import { Model, Column, Table, DataType, Index } from 'sequelize-typescript';
import {
  NotificationChannelName,
  NotificationType,
  NOTIFICATION_CHANNEL,
} from '../../common/domain.constants';

export interface NotificationAttributes {
  id: string;
  userId: string;
  channel: NotificationChannelName;
  type: NotificationType;
  destination: string;
  subject: string | null;
  body: string;
  metadata: Record<string, unknown> | null;
  status: 'SENT' | 'FAILED' | 'QUEUED';
  error: string | null;
  createdAt: Date;
}

export interface NotificationCreationAttributes {
  id?: string;
  userId: string;
  channel?: NotificationChannelName;
  type: NotificationType;
  destination: string;
  subject?: string | null;
  body: string;
  metadata?: Record<string, unknown> | null;
  status?: 'SENT' | 'FAILED' | 'QUEUED';
  error?: string | null;
}

@Table({ tableName: 'notifications', underscored: true })
export class Notification extends Model<NotificationAttributes, NotificationCreationAttributes> {
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4, primaryKey: true })
  declare id: string;

  @Index({ name: 'notifications_user_idx' })
  @Column({ type: DataType.UUID, allowNull: false })
  declare userId: string;

  @Column({
    type: DataType.ENUM(...Object.values(NOTIFICATION_CHANNEL)),
    allowNull: false,
    defaultValue: NOTIFICATION_CHANNEL.EMAIL,
  })
  declare channel: NotificationChannelName;

  @Column({ type: DataType.STRING(50), allowNull: false })
  declare type: NotificationType;

  @Column({ type: DataType.STRING(255), allowNull: false })
  declare destination: string;

  @Column({ type: DataType.STRING(255), allowNull: true })
  declare subject: string | null;

  @Column({ type: DataType.TEXT, allowNull: false })
  declare body: string;

  @Column({ type: DataType.JSON, allowNull: true })
  declare metadata: Record<string, unknown> | null;

  @Column({
    type: DataType.ENUM('SENT', 'FAILED', 'QUEUED'),
    allowNull: false,
    defaultValue: 'QUEUED',
  })
  declare status: 'SENT' | 'FAILED' | 'QUEUED';

  @Column({ type: DataType.TEXT, allowNull: true })
  declare error: string | null;

  public toJson() {
    return {
      id: this.id,
      userId: this.userId,
      channel: this.channel,
      type: this.type,
      destination: this.destination,
      subject: this.subject,
      status: this.status,
      createdAt: this.createdAt,
    };
  }
}
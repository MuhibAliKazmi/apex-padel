import { Model, Column, Table, DataType, Index, Unique } from 'sequelize-typescript';
import {
  PaymentProviderName,
  PaymentStatus,
  PAYMENT_PROVIDER,
  PAYMENT_STATUS,
} from '../../common/domain.constants';

export interface PaymentAttributes {
  id: string;
  bookingId: string;
  provider: PaymentProviderName;
  providerPaymentId: string;
  providerEventId: string | null;
  amount: number;
  currency: string;
  status: PaymentStatus;
  metadata: Record<string, unknown> | null;
  paidAt: Date | null;
  refundedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaymentCreationAttributes {
  id?: string;
  bookingId: string;
  provider: PaymentProviderName;
  providerPaymentId: string;
  providerEventId?: string | null;
  amount: number;
  currency: string;
  status?: PaymentStatus;
  metadata?: Record<string, unknown> | null;
  paidAt?: Date | null;
  refundedAt?: Date | null;
}

@Table({ tableName: 'payments', underscored: true })
export class Payment extends Model<PaymentAttributes, PaymentCreationAttributes> {
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4, primaryKey: true })
  declare id: string;

  @Unique('payments_booking_unique')
  @Index({ name: 'payments_booking_idx' })
  @Column({ type: DataType.UUID, allowNull: false })
  declare bookingId: string;

  @Column({ type: DataType.STRING(30), allowNull: false })
  declare provider: PaymentProviderName;

  @Column({ type: DataType.STRING(120), allowNull: false })
  declare providerPaymentId: string;

  @Unique('payments_event_unique')
  @Column({ type: DataType.STRING(120), allowNull: true })
  declare providerEventId: string | null;

  @Column({ type: DataType.INTEGER, allowNull: false })
  declare amount: number;

  @Column({ type: DataType.STRING(8), allowNull: false, defaultValue: 'PKR' })
  declare currency: string;

  @Column({
    type: DataType.ENUM(...Object.values(PAYMENT_STATUS)),
    allowNull: false,
    defaultValue: PAYMENT_STATUS.PENDING,
  })
  declare status: PaymentStatus;

  @Column({ type: DataType.JSON, allowNull: true })
  declare metadata: Record<string, unknown> | null;

  @Column({ type: DataType.DATE, allowNull: true })
  declare paidAt: Date | null;

  @Column({ type: DataType.DATE, allowNull: true })
  declare refundedAt: Date | null;

  public toJson() {
    return {
      id: this.id,
      bookingId: this.bookingId,
      provider: this.provider,
      providerPaymentId: this.providerPaymentId,
      amount: Number(this.amount),
      currency: this.currency,
      status: this.status,
      paidAt: this.paidAt,
      refundedAt: this.refundedAt,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
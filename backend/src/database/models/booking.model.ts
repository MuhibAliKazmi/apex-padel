import { Model, Column, Table, DataType, Index } from 'sequelize-typescript';
import {
  BookingSource,
  BookingStatus,
  BOOKING_SOURCE,
  BOOKING_STATUS,
} from '../../common/domain.constants';

export interface BookingAttributes {
  id: string;
  bookingReference: string;
  userId: string | null;
  courtId: string;
  startTime: Date;
  endTime: Date;
  durationMinutes: number;
  status: BookingStatus;
  holdExpiresAt: Date | null;
  totalAmount: number;
  currency: string;
  source: BookingSource;
  cancellationReason: string | null;
  cancelledAt: Date | null;
  rescheduledFromId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface BookingCreationAttributes {
  id?: string;
  bookingReference: string;
  userId?: string | null;
  courtId: string;
  startTime: Date;
  endTime: Date;
  durationMinutes: number;
  status?: BookingStatus;
  holdExpiresAt?: Date | null;
  totalAmount: number;
  currency: string;
  source?: BookingSource;
  cancellationReason?: string | null;
  cancelledAt?: Date | null;
  rescheduledFromId?: string | null;
}

@Table({ tableName: 'bookings', underscored: true })
export class Booking extends Model<BookingAttributes, BookingCreationAttributes> {
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4, primaryKey: true })
  declare id: string;

  @Index({ unique: true, name: 'bookings_reference_unique' })
  @Column({ type: DataType.STRING(24), allowNull: false })
  declare bookingReference: string;

  @Column({ type: DataType.UUID, allowNull: true })
  declare userId: string | null;

  @Index({ name: 'bookings_court_start_idx' })
  @Column({ type: DataType.UUID, allowNull: false })
  declare courtId: string;

  @Index({ name: 'bookings_court_start_idx' })
  @Index({ name: 'bookings_start_status_idx' })
  @Column({ type: DataType.DATE, allowNull: false })
  declare startTime: Date;

  @Column({ type: DataType.DATE, allowNull: false })
  declare endTime: Date;

  @Column({ type: DataType.INTEGER, allowNull: false })
  declare durationMinutes: number;

  @Index({ name: 'bookings_start_status_idx' })
  @Column({
    type: DataType.ENUM(...Object.values(BOOKING_STATUS)),
    allowNull: false,
    defaultValue: BOOKING_STATUS.PENDING,
  })
  declare status: BookingStatus;

  @Column({ type: DataType.DATE, allowNull: true })
  declare holdExpiresAt: Date | null;

  @Column({ type: DataType.INTEGER, allowNull: false })
  declare totalAmount: number;

  @Column({ type: DataType.STRING(8), allowNull: false, defaultValue: 'PKR' })
  declare currency: string;

  @Column({
    type: DataType.ENUM(...Object.values(BOOKING_SOURCE)),
    allowNull: false,
    defaultValue: BOOKING_SOURCE.CUSTOMER,
  })
  declare source: BookingSource;

  @Column({ type: DataType.TEXT, allowNull: true })
  declare cancellationReason: string | null;

  @Column({ type: DataType.DATE, allowNull: true })
  declare cancelledAt: Date | null;

  @Column({ type: DataType.UUID, allowNull: true })
  declare rescheduledFromId: string | null;

  public toJson() {
    return {
      id: this.id,
      bookingReference: this.bookingReference,
      userId: this.userId,
      courtId: this.courtId,
      startTime: this.startTime,
      endTime: this.endTime,
      durationMinutes: this.durationMinutes,
      status: this.status,
      holdExpiresAt: this.holdExpiresAt,
      totalAmount: Number(this.totalAmount),
      currency: this.currency,
      source: this.source,
      cancellationReason: this.cancellationReason,
      cancelledAt: this.cancelledAt,
      rescheduledFromId: this.rescheduledFromId,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
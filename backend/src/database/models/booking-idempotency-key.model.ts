import { Model, Column, Table, DataType, Unique } from 'sequelize-typescript';

export interface BookingIdempotencyKeyAttributes {
  id: string;
  key: string;
  bookingId: string;
  userId: string;
  createdAt: Date;
}

export interface BookingIdempotencyKeyCreationAttributes {
  id?: string;
  key: string;
  bookingId: string;
  userId: string;
}

@Table({ tableName: 'booking_idempotency_keys', underscored: true })
export class BookingIdempotencyKey extends Model<
  BookingIdempotencyKeyAttributes,
  BookingIdempotencyKeyCreationAttributes
> {
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4, primaryKey: true })
  declare id: string;

  @Unique('idempotency_key_unique')
  @Column({ type: DataType.STRING(120), allowNull: false })
  declare key: string;

  @Column({ type: DataType.UUID, allowNull: false })
  declare bookingId: string;

  @Column({ type: DataType.UUID, allowNull: false })
  declare userId: string;
}
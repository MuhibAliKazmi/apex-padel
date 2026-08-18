import { Model, Column, Table, DataType, Index, Unique } from 'sequelize-typescript';

export interface RefreshTokenAttributes {
  id: string;
  userId: string;
  tokenHash: string;
  userAgent: string | null;
  ip: string | null;
  expiresAt: Date;
  revokedAt: Date | null;
  replacedByTokenHash: string | null;
  createdAt: Date;
}

export interface RefreshTokenCreationAttributes {
  id?: string;
  userId: string;
  tokenHash: string;
  userAgent?: string | null;
  ip?: string | null;
  expiresAt: Date;
  revokedAt?: Date | null;
  replacedByTokenHash?: string | null;
}

@Table({ tableName: 'refresh_tokens', underscored: true })
export class RefreshToken extends Model<
  RefreshTokenAttributes,
  RefreshTokenCreationAttributes
> {
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4, primaryKey: true })
  declare id: string;

  @Index({ name: 'refresh_tokens_user_idx' })
  @Column({ type: DataType.UUID, allowNull: false })
  declare userId: string;

  @Unique('refresh_tokens_hash_unique')
  @Column({ type: DataType.STRING(64), allowNull: false })
  declare tokenHash: string;

  @Column({ type: DataType.STRING(255), allowNull: true })
  declare userAgent: string | null;

  @Column({ type: DataType.STRING(45), allowNull: true })
  declare ip: string | null;

  @Column({ type: DataType.DATE, allowNull: false })
  declare expiresAt: Date;

  @Column({ type: DataType.DATE, allowNull: true })
  declare revokedAt: Date | null;

  @Column({ type: DataType.STRING(64), allowNull: true })
  declare replacedByTokenHash: string | null;
}
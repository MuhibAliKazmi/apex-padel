import { Model, Column, Table, DataType } from 'sequelize-typescript';
import { AuditAction } from '../../common/domain.constants';

export interface AuditLogAttributes {
  id: string;
  actorId: string | null;
  actorRole: string | null;
  action: AuditAction;
  entityType: string | null;
  entityId: string | null;
  details: Record<string, unknown> | null;
  ip: string | null;
  userAgent: string | null;
  createdAt: Date;
}

export interface AuditLogCreationAttributes {
  id?: string;
  actorId?: string | null;
  actorRole?: string | null;
  action: AuditAction;
  entityType?: string | null;
  entityId?: string | null;
  details?: Record<string, unknown> | null;
  ip?: string | null;
  userAgent?: string | null;
}

@Table({ tableName: 'audit_logs', underscored: true })
export class AuditLog extends Model<AuditLogAttributes, AuditLogCreationAttributes> {
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4, primaryKey: true })
  declare id: string;

  @Column({ type: DataType.UUID, allowNull: true })
  declare actorId: string | null;

  @Column({ type: DataType.STRING(30), allowNull: true })
  declare actorRole: string | null;

  @Column({ type: DataType.STRING(50), allowNull: false })
  declare action: AuditAction;

  @Column({ type: DataType.STRING(50), allowNull: true })
  declare entityType: string | null;

  @Column({ type: DataType.STRING(64), allowNull: true })
  declare entityId: string | null;

  @Column({ type: DataType.JSON, allowNull: true })
  declare details: Record<string, unknown> | null;

  @Column({ type: DataType.STRING(45), allowNull: true })
  declare ip: string | null;

  @Column({ type: DataType.STRING(255), allowNull: true })
  declare userAgent: string | null;
}
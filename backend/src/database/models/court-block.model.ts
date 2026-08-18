import { Model, Column, Table, DataType } from 'sequelize-typescript';

export interface CourtBlockAttributes {
  id: string;
  courtId: string;
  startsAt: Date;
  endsAt: Date;
  reason: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CourtBlockCreationAttributes {
  id?: string;
  courtId: string;
  startsAt: Date;
  endsAt: Date;
  reason: string;
  createdBy: string;
}

@Table({ tableName: 'court_blocks', underscored: true })
export class CourtBlock extends Model<CourtBlockAttributes, CourtBlockCreationAttributes> {
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4, primaryKey: true })
  declare id: string;

  @Column({ type: DataType.UUID, allowNull: false })
  declare courtId: string;

  @Column({ type: DataType.DATE, allowNull: false })
  declare startsAt: Date;

  @Column({ type: DataType.DATE, allowNull: false })
  declare endsAt: Date;

  @Column({ type: DataType.TEXT, allowNull: false })
  declare reason: string;

  @Column({ type: DataType.UUID, allowNull: false })
  declare createdBy: string;

  public toJson() {
    return {
      id: this.id,
      courtId: this.courtId,
      startsAt: this.startsAt,
      endsAt: this.endsAt,
      reason: this.reason,
      createdBy: this.createdBy,
      createdAt: this.createdAt,
    };
  }
}
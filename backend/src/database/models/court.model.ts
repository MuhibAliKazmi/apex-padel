import { Model, Column, Table, DataType, Unique } from 'sequelize-typescript';
import { CourtStatus, COURT_STATUS } from '../../common/domain.constants';

export interface CourtAttributes {
  id: string;
  name: string;
  description: string | null;
  type: string | null;
  status: CourtStatus;
  features: string[];
  imageUrl: string | null;
  sortOrder: number;
  priceMultiplier: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CourtCreationAttributes {
  id?: string;
  name: string;
  description?: string | null;
  type?: string | null;
  status?: CourtStatus;
  features?: string[];
  imageUrl?: string | null;
  sortOrder?: number;
  priceMultiplier?: number;
}

@Table({ tableName: 'courts', underscored: true })
export class Court extends Model<CourtAttributes, CourtCreationAttributes> {
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4, primaryKey: true })
  declare id: string;

  @Unique('courts_name_unique')
  @Column({ type: DataType.STRING(80), allowNull: false })
  declare name: string;

  @Column({ type: DataType.TEXT, allowNull: true })
  declare description: string | null;

  @Column({ type: DataType.STRING(40), allowNull: true })
  declare type: string | null;

  @Column({
    type: DataType.ENUM(...Object.values(COURT_STATUS)),
    allowNull: false,
    defaultValue: COURT_STATUS.AVAILABLE,
  })
  declare status: CourtStatus;

  @Column({ type: DataType.JSON, allowNull: false, defaultValue: [] })
  declare features: string[];

  @Column({ type: DataType.STRING(500), allowNull: true })
  declare imageUrl: string | null;

  @Column({ type: DataType.INTEGER, allowNull: false, defaultValue: 0 })
  declare sortOrder: number;

  @Column({ type: DataType.DECIMAL(4, 2), allowNull: false, defaultValue: 1 })
  declare priceMultiplier: number;

  public toJson() {
    return {
      id: this.id,
      name: this.name,
      courtNo: this.sortOrder,
      description: this.description,
      type: this.type,
      status: this.status,
      features: this.features ?? [],
      imageUrl: this.imageUrl,
      sortOrder: this.sortOrder,
      priceMultiplier: Number(this.priceMultiplier),
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
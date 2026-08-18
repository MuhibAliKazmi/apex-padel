import { Model, Column, Table, DataType, Index } from 'sequelize-typescript';
import { PriceRuleType, PRICE_RULE_TYPE } from '../../common/domain.constants';

export interface PriceRuleAttributes {
  id: string;
  name: string;
  ruleType: PriceRuleType;
  multiplier: number;
  startTime: string | null;
  endTime: string | null;
  daysOfWeek: number[] | null;
  minDurationMinutes: number | null;
  maxDurationMinutes: number | null;
  courtId: string | null;
  active: boolean;
  priority: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface PriceRuleCreationAttributes {
  id?: string;
  name: string;
  ruleType: PriceRuleType;
  multiplier: number;
  startTime?: string | null;
  endTime?: string | null;
  daysOfWeek?: number[] | null;
  minDurationMinutes?: number | null;
  maxDurationMinutes?: number | null;
  courtId?: string | null;
  active?: boolean;
  priority?: number;
}

@Table({ tableName: 'price_rules', underscored: true })
export class PriceRule extends Model<PriceRuleAttributes, PriceRuleCreationAttributes> {
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4, primaryKey: true })
  declare id: string;

  @Column({ type: DataType.STRING(100), allowNull: false })
  declare name: string;

  @Column({ type: DataType.ENUM(...Object.values(PRICE_RULE_TYPE)), allowNull: false })
  declare ruleType: PriceRuleType;

  @Column({ type: DataType.DECIMAL(6, 2), allowNull: false, defaultValue: 1 })
  declare multiplier: number;

  @Column({ type: DataType.STRING(5), allowNull: true })
  declare startTime: string | null;

  @Column({ type: DataType.STRING(5), allowNull: true })
  declare endTime: string | null;

  @Column({ type: DataType.JSON, allowNull: true })
  declare daysOfWeek: number[] | null;

  @Column({ type: DataType.INTEGER, allowNull: true })
  declare minDurationMinutes: number | null;

  @Column({ type: DataType.INTEGER, allowNull: true })
  declare maxDurationMinutes: number | null;

  @Index({ name: 'price_rules_court_idx' })
  @Column({ type: DataType.UUID, allowNull: true })
  declare courtId: string | null;

  @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: true })
  declare active: boolean;

  @Column({ type: DataType.INTEGER, allowNull: false, defaultValue: 100 })
  declare priority: number;

  public toJson() {
    return {
      id: this.id,
      name: this.name,
      ruleType: this.ruleType,
      multiplier: Number(this.multiplier),
      startTime: this.startTime,
      endTime: this.endTime,
      daysOfWeek: this.daysOfWeek,
      minDurationMinutes: this.minDurationMinutes,
      maxDurationMinutes: this.maxDurationMinutes,
      courtId: this.courtId,
      active: this.active,
      priority: this.priority,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
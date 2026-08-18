import { Model, Column, Table, DataType, Unique } from 'sequelize-typescript';

export interface SettingAttributes {
  key: string;
  value: string;
}

@Table({ tableName: 'settings', underscored: true, timestamps: true })
export class Setting extends Model<SettingAttributes, SettingAttributes> {
  @Unique('settings_key_unique')
  @Column({ type: DataType.STRING(80), primaryKey: true, allowNull: false })
  declare key: string;

  @Column({ type: DataType.TEXT, allowNull: false })
  declare value: string;

  public getJsonValue<T>(): T {
    try {
      return JSON.parse(this.value) as T;
    } catch {
      return {} as T;
    }
  }
}
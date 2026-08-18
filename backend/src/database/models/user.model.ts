import {
  Model,
  Column,
  Table,
  DataType,
  Unique,
  Index,
  BeforeCreate,
  BeforeUpdate,
} from 'sequelize-typescript';
import * as bcrypt from 'bcryptjs';
import { Role, USER_ROLES } from '../../common/domain.constants';

export interface UserAttributes {
  id: string;
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  role: Role;
  emailVerifiedAt: Date | null;
  verificationTokenHash: string | null;
  verificationTokenExpiresAt: Date | null;
  resetTokenHash: string | null;
  resetTokenExpiresAt: Date | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserCreationAttributes {
  id?: string;
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  role?: Role;
  emailVerifiedAt?: Date | null;
  isActive?: boolean;
}

const SALT_ROUNDS = 12;

@Table({ tableName: 'users', underscored: true })
export class User extends Model<UserAttributes, UserCreationAttributes> {
  @Column({ type: DataType.UUID, defaultValue: DataType.UUIDV4, primaryKey: true })
  declare id: string;

  @Unique('users_email_unique')
  @Column({ type: DataType.STRING(255), allowNull: false })
  declare email: string;

  @Column({ type: DataType.STRING(255), allowNull: false })
  declare passwordHash: string;

  @Column({ type: DataType.STRING(80), allowNull: false })
  declare firstName: string;

  @Column({ type: DataType.STRING(80), allowNull: false })
  declare lastName: string;

  @Column({ type: DataType.STRING(32), allowNull: true })
  declare phone: string | null;

  @Column({
    type: DataType.ENUM(...USER_ROLES),
    allowNull: false,
    defaultValue: 'CUSTOMER',
  })
  declare role: Role;

  @Column({ type: DataType.DATE, allowNull: true })
  declare emailVerifiedAt: Date | null;

  @Column({ type: DataType.STRING(64), allowNull: true })
  declare verificationTokenHash: string | null;

  @Column({ type: DataType.DATE, allowNull: true })
  declare verificationTokenExpiresAt: Date | null;

  @Column({ type: DataType.STRING(64), allowNull: true })
  declare resetTokenHash: string | null;

  @Column({ type: DataType.DATE, allowNull: true })
  declare resetTokenExpiresAt: Date | null;

  @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: true })
  declare isActive: boolean;

  private get hashedPassword(): string {
    return this.getDataValue('passwordHash');
  }

  private set hashedPassword(value: string) {
    this.setDataValue('passwordHash', value);
  }

  public async verifyPassword(plain: string): Promise<boolean> {
    return bcrypt.compare(plain, this.hashedPassword);
  }

  @BeforeCreate
  static async hashBeforeCreate(user: User): Promise<void> {
    user.passwordHash = await bcrypt.hash(user.hashedPassword, SALT_ROUNDS);
  }

  @BeforeUpdate
  static async hashBeforeUpdate(user: User): Promise<void> {
    if (user.changed('passwordHash')) {
      user.passwordHash = await bcrypt.hash(user.hashedPassword, SALT_ROUNDS);
    }
  }

  public toPublicJson() {
    return {
      id: this.id,
      email: this.email,
      firstName: this.firstName,
      lastName: this.lastName,
      phone: this.phone,
      role: this.role,
      emailVerified: Boolean(this.emailVerifiedAt),
      isActive: this.isActive,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
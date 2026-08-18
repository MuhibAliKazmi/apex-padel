import * as dotenv from 'dotenv';
dotenv.config();

export interface DatabaseConfig {
  dialect: 'sqlite' | 'postgres' | 'mysql';
  storage?: string;
  host?: string;
  port?: number;
  database?: string;
  username?: string;
  password?: string;
  define: { underscored: boolean; timestamps: boolean };
  logging: boolean | ((sql: string) => void);
}

export const databaseConfig: DatabaseConfig = {
  dialect: (process.env.DB_DIALECT as 'sqlite' | 'postgres' | 'mysql') || 'sqlite',
  storage: process.env.DB_STORAGE || './data/apex-dev.sqlite',
  host: process.env.DB_HOST,
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : undefined,
  database: process.env.DB_NAME || 'apex',
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  define: {
    underscored: true,
    timestamps: true,
  },
  logging: process.env.NODE_ENV === 'development' ? console.log : false,
};
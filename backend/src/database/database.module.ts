import { Global, Module } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { databaseConfig } from '../config/database.config';
import { MODELS, defineAssociations } from './models';

@Global()
@Module({
  providers: [
    {
      provide: 'SEQUELIZE',
      useFactory: async (): Promise<Sequelize> => {
        const sequelize = new Sequelize({
          dialect: databaseConfig.dialect,
          storage: databaseConfig.dialect === 'sqlite' ? databaseConfig.storage : undefined,
          host: databaseConfig.dialect === 'sqlite' ? undefined : databaseConfig.host,
          port: databaseConfig.dialect === 'sqlite' ? undefined : databaseConfig.port,
          database: databaseConfig.dialect === 'sqlite' ? undefined : databaseConfig.database,
          username: databaseConfig.dialect === 'sqlite' ? undefined : databaseConfig.username,
          password: databaseConfig.dialect === 'sqlite' ? undefined : databaseConfig.password,
          logging:
            process.env.NODE_ENV === 'test' || process.env.DB_LOGGING !== 'true'
              ? false
              : (sql: string) => console.log(sql),
          define: {
            underscored: true,
            timestamps: true,
          },
          // SQLite must use a single connection (in-memory DBs are per-connection;
          // a single writer also guarantees deterministic serialization of the
          // booking conflict check). Postgres uses a real pool + SERIALIZABLE retries.
          pool:
            databaseConfig.dialect === 'sqlite'
              ? { max: 1, min: 1, acquire: 30000, idle: 10000 }
              : { max: 10, min: 0, acquire: 30000, idle: 10000 },
        });
        sequelize.addModels(MODELS);
        defineAssociations();
        return sequelize;
      },
    },
  ],
  exports: ['SEQUELIZE'],
})
export class DatabaseModule {}
import { Test } from '@nestjs/testing';
import { Global, INestApplication, Module, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ThrottlerModule } from '@nestjs/throttler';
import { Sequelize } from 'sequelize-typescript';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { MODELS, defineAssociations } from '../src/database/models/index';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';
import { TestAppModule } from './test-app.module';
import { runMigrations, seedBaseline } from './helpers/migrate';

export interface TestApp {
  app: INestApplication;
  sequelize: Sequelize;
  events: EventEmitter2;
}

@Global()
@Module({
  providers: [{ provide: 'SEQUELIZE', useValue: null }],
  exports: ['SEQUELIZE'],
})
class TestSequelizeModule {}

export async function createTestApp(): Promise<TestApp> {
  const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: ':memory:',
    logging: false,
    pool: { max: 1, min: 1, acquire: 30000, idle: 10000 },
    define: { underscored: true, timestamps: true },
  });
  await sequelize.authenticate();
  sequelize.addModels(MODELS);
  defineAssociations();
  await runMigrations(sequelize as unknown as import('sequelize').Sequelize);
  await seedBaseline(sequelize as unknown as import('sequelize').Sequelize);

  const moduleRef = await Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({ isGlobal: true }),
      ScheduleModule.forRoot(),
      EventEmitterModule.forRoot(),
      ThrottlerModule.forRoot([{ ttl: 60000, limit: 100000 }]),
      TestSequelizeModule,
      TestAppModule,
    ],
    providers: [{ provide: 'SEQUELIZE', useValue: sequelize }],
  }).overrideProvider('SEQUELIZE').useValue(sequelize)
    .compile();

  const app = moduleRef.createNestApplication();
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  await app.init();

  const events = app.get(EventEmitter2);
  return { app, sequelize, events };
}

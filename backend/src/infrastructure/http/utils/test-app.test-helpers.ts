import { INestApplication, Provider, Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { configureApp } from '../../../app.setup';

export interface TestAppOptions {
  controllers: Type<unknown>[];
  providers?: Provider[];
}
export const createTestApp = async ({
  controllers,
  providers = [],
}: TestAppOptions): Promise<INestApplication> => {
  const moduleRef = await Test.createTestingModule({
    controllers,
    providers,
  }).compile();

  const app = moduleRef.createNestApplication({ logger: false });
  configureApp(app, { corsOrigin: ['http://localhost:5173'] });
  await app.init();
  return app;
};

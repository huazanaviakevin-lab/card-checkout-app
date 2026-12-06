import { INestApplication, ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';

export const API_PREFIX = 'api/v1';

export interface SetupOptions {
  corsOrigin: string[];
}
export const configureApp = (
  app: INestApplication,
  { corsOrigin }: SetupOptions,
): INestApplication => {
  app.use(helmet());
  app.enableCors({
    origin: corsOrigin,
    methods: ['GET', 'POST', 'PATCH'],
    allowedHeaders: ['Content-Type'],
  });
  app.setGlobalPrefix(API_PREFIX);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  return app;
};

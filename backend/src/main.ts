import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { API_PREFIX, configureApp } from './app.setup';
import { DOCS_PATH, setupSwagger } from './app.swagger';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  configureApp(app, { corsOrigin: config.getOrThrow<string[]>('corsOrigin') });
  setupSwagger(app);
  app.enableShutdownHooks();

  const port = config.getOrThrow<number>('port');
  await app.listen(port);

  const logger = new Logger('Bootstrap');
  logger.log(`API running on http://localhost:${port}/${API_PREFIX}`);
  logger.log(`Docs on http://localhost:${port}/${DOCS_PATH}`);
}

void bootstrap();

import serverlessExpress from '@codegenie/serverless-express';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { Handler } from 'aws-lambda';
import type { Express } from 'express';
import { configureApp } from '../app.setup';
import { setupSwagger } from '../app.swagger';
import { awsRuntimeEnvDeps, loadRuntimeEnv } from './runtime-env';

/** Entry point of the API on AWS Lambda (behind API Gateway and CloudFront). */
const bootstrap = async (): Promise<Handler> => {
  await loadRuntimeEnv(process.env, awsRuntimeEnvDeps());
  // Imported after the secrets are in process.env: the config module
  // validates the environment as soon as it is loaded.
  const { AppModule } = await import('../app.module.js');
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  configureApp(app, { corsOrigin: config.getOrThrow<string[]>('corsOrigin') });
  setupSwagger(app);
  const express = app.getHttpAdapter().getInstance() as Express;
  // The client IP comes in X-Forwarded-For (CloudFront → API Gateway).
  express.set('trust proxy', true);
  await app.init();

  return serverlessExpress({
    app: express,
    binarySettings: { contentTypes: ['image/*'] },
  }) as Handler;
};

let ready: Promise<Handler> | undefined;

export const handler: Handler = async (event, context, callback) => {
  ready ??= bootstrap().catch((error: unknown) => {
    ready = undefined; // the next request tries again
    throw error;
  });
  const serve = await ready;
  return serve(event, context, callback) as unknown;
};

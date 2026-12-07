import { Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { buildConfig } from '../config/configuration';
import { seedProducts } from '../infrastructure/persistence/seeds/seed-products';
import { buildTypeOrmOptions } from '../infrastructure/persistence/typeorm.config';
import { awsRuntimeEnvDeps, loadRuntimeEnv } from './runtime-env';

const logger = new Logger('Migrate');

/**
 * Runs after every deploy (CDK trigger): applies the pending migrations and
 * seeds the dummy products. Both steps are safe to repeat.
 */
export const handler = async () => {
  await loadRuntimeEnv(process.env, awsRuntimeEnvDeps());
  const dataSource = new DataSource(
    buildTypeOrmOptions(buildConfig().database),
  );
  await dataSource.initialize();
  try {
    const migrations = await dataSource.runMigrations({ transaction: 'each' });
    const seed = await seedProducts(dataSource);
    const summary = { migrations: migrations.map((m) => m.name), seed };
    logger.log(JSON.stringify(summary));
    return summary;
  } finally {
    await dataSource.destroy();
  }
};

import { Logger } from '@nestjs/common';
import dataSource from '../data-source';
import { seedProducts } from './seed-products';

const logger = new Logger('Seed');

async function runSeeds(): Promise<void> {
  await dataSource.initialize();
  try {
    const { inserted, updated } = await seedProducts(dataSource);
    logger.log(
      `Products seeded: ${inserted} inserted, ${updated} images updated`,
    );
  } finally {
    await dataSource.destroy();
  }
}

runSeeds().catch((error: unknown) => {
  logger.error('Seeding failed', error instanceof Error ? error.stack : error);
  process.exit(1);
});

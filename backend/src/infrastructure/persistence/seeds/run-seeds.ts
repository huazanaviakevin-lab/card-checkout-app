import { Logger } from '@nestjs/common';
import dataSource from '../data-source';
import { ProductOrmEntity } from '../entities/product.orm-entity';
import { PRODUCTS_SEED } from './products.seed-data';

const logger = new Logger('Seed');

/**
 * Inserts the dummy products. Existing products are left untouched
 * (ON CONFLICT DO NOTHING), so the stock is never reset by a re-run.
 */
async function runSeeds(): Promise<void> {
  await dataSource.initialize();
  try {
    const result = await dataSource
      .createQueryBuilder()
      .insert()
      .into(ProductOrmEntity)
      .values(PRODUCTS_SEED)
      .orIgnore()
      .returning(['id'])
      .execute();

    // With ON CONFLICT DO NOTHING, Postgres only returns the rows it inserted.
    const inserted = (result.raw as unknown[]).length;
    logger.log(
      `Products seeded: ${inserted} inserted, ${PRODUCTS_SEED.length - inserted} already existed`,
    );
  } finally {
    await dataSource.destroy();
  }
}

runSeeds().catch((error: unknown) => {
  logger.error('Seeding failed', error instanceof Error ? error.stack : error);
  process.exit(1);
});

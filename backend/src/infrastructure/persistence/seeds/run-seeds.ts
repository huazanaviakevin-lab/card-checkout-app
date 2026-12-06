import { Logger } from '@nestjs/common';
import { readFileSync } from 'fs';
import { extname, join } from 'path';
import dataSource from '../data-source';
import { ProductOrmEntity } from '../entities/product.orm-entity';
import { PRODUCTS_SEED, ProductSeed } from './products.seed-data';

const logger = new Logger('Seed');

const IMAGES_DIR = join(__dirname, 'images');
const MIME_TYPES: Record<string, string> = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

const toRow = ({ imageFile, ...product }: ProductSeed) => {
  const mimeType = MIME_TYPES[extname(imageFile).toLowerCase()];
  if (!mimeType) {
    throw new Error(`Unsupported image type: ${imageFile}`);
  }
  return {
    ...product,
    image: readFileSync(join(IMAGES_DIR, imageFile)).toString('base64'),
    imageMimeType: mimeType,
  };
};

/**
 * Inserts the dummy products. For products that already exist only the
 * image is refreshed, so the stock is never reset by a re-run.
 */
async function runSeeds(): Promise<void> {
  await dataSource.initialize();
  try {
    const result = await dataSource
      .createQueryBuilder()
      .insert()
      .into(ProductOrmEntity)
      .values(PRODUCTS_SEED.map(toRow))
      .orUpdate(['image', 'image_mime_type'], ['id'])
      .returning('id, (xmax = 0) AS inserted')
      .execute();

    // xmax = 0 means Postgres inserted the row instead of updating it.
    const rows = result.raw as { inserted: boolean }[];
    const inserted = rows.filter((row) => row.inserted).length;
    logger.log(
      `Products seeded: ${inserted} inserted, ${rows.length - inserted} images updated`,
    );
  } finally {
    await dataSource.destroy();
  }
}

runSeeds().catch((error: unknown) => {
  logger.error('Seeding failed', error instanceof Error ? error.stack : error);
  process.exit(1);
});

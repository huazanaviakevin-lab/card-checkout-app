import { readFileSync } from 'fs';
import { extname, join } from 'path';
import { DataSource } from 'typeorm';
import { ProductOrmEntity } from '../entities/product.orm-entity';
import { PRODUCTS_SEED, ProductSeed } from './products.seed-data';

const IMAGES_DIR = join(__dirname, 'images');
const MIME_TYPES: Record<string, string> = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

export interface SeedSummary {
  inserted: number;
  updated: number;
}

export const toProductRow = ({ imageFile, ...product }: ProductSeed) => {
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
export const seedProducts = async (
  dataSource: DataSource,
  seed: ProductSeed[] = PRODUCTS_SEED,
): Promise<SeedSummary> => {
  const result = await dataSource
    .createQueryBuilder()
    .insert()
    .into(ProductOrmEntity)
    .values(seed.map(toProductRow))
    .orUpdate(['image', 'image_mime_type'], ['id'])
    .returning('id, (xmax = 0) AS inserted')
    .execute();

  // xmax = 0 means Postgres inserted the row instead of updating it.
  const rows = result.raw as { inserted: boolean }[];
  const inserted = rows.filter((row) => row.inserted).length;
  return { inserted, updated: rows.length - inserted };
};

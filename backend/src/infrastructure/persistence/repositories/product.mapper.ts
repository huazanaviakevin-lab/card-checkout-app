import { Product } from '../../../domain/product/product';
import { ProductOrmEntity } from '../entities/product.orm-entity';

/** Converts a database row into a domain Product. */
export const toDomainProduct = (row: ProductOrmEntity): Product =>
  Product.create({
    id: row.id,
    name: row.name,
    description: row.description,
    price: row.price,
    stock: row.stock,
    imageUrl: row.imageUrl,
  }).match({
    ok: (product) => product,
    err: (error) => {
      throw new Error(
        `Invalid product row ${row.id}: ${JSON.stringify(error)}`,
      );
    },
  });

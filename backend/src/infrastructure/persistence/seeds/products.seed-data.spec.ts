import { Product } from '../../../domain/product/product';
import { PRODUCTS_SEED } from './products.seed-data';

describe('PRODUCTS_SEED', () => {
  it('has unique ids', () => {
    const ids = PRODUCTS_SEED.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(PRODUCTS_SEED.map((p) => [p.name, p]))(
    '"%s" follows the product rules',
    (_name, props) => {
      expect(Product.create(props).isOk()).toBe(true);
    },
  );
});

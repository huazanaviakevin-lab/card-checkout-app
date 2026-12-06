import { Product, ProductProps } from './product';

const validProps: ProductProps = {
  id: '6f1c2b0e-3a4d-4c5e-9f60-7a8b9c0d1e2f',
  name: 'Wireless headphones',
  description: 'Bluetooth over-ear headphones',
  price: 189900,
  stock: 10,
  imageUrl: '/images/products/headphones.webp',
};

describe('Product', () => {
  describe('create', () => {
    it('creates a product with valid data', () => {
      const result = Product.create(validProps);

      expect(result.isOk()).toBe(true);
      const product = result.unwrapOr(undefined as never);
      expect(product.id).toBe(validProps.id);
      expect(product.name).toBe('Wireless headphones');
      expect(product.description).toBe('Bluetooth over-ear headphones');
      expect(product.price).toBe(189900);
      expect(product.stock).toBe(10);
      expect(product.imageUrl).toBe('/images/products/headphones.webp');
    });

    it('trims the name', () => {
      const result = Product.create({ ...validProps, name: '  Mouse  ' });
      expect(result.isOk() && result.value.name).toBe('Mouse');
    });

    it('accepts a product with zero stock', () => {
      expect(Product.create({ ...validProps, stock: 0 }).isOk()).toBe(true);
    });

    it.each([
      ['an empty name', { name: '   ' }, 'name must not be empty'],
      ['a zero price', { price: 0 }, 'price must be a positive integer in COP'],
      [
        'a negative price',
        { price: -100 },
        'price must be a positive integer in COP',
      ],
      [
        'a decimal price',
        { price: 10.5 },
        'price must be a positive integer in COP',
      ],
      [
        'a negative stock',
        { stock: -1 },
        'stock must be a non-negative integer',
      ],
      [
        'a decimal stock',
        { stock: 1.5 },
        'stock must be a non-negative integer',
      ],
    ])('rejects %s', (_case, override, reason) => {
      const result = Product.create({ ...validProps, ...override });

      expect(result.isErr() && result.error).toEqual({
        type: 'INVALID_PRODUCT',
        reason,
      });
    });
  });

  describe('isInStock', () => {
    it('is true when there are units left', () => {
      const result = Product.create({ ...validProps, stock: 1 });
      expect(result.isOk() && result.value.isInStock()).toBe(true);
    });

    it('is false when the stock is zero', () => {
      const result = Product.create({ ...validProps, stock: 0 });
      expect(result.isOk() && result.value.isInStock()).toBe(false);
    });
  });

  describe('toPrimitives', () => {
    it('returns a copy of the product data', () => {
      const result = Product.create(validProps);
      const primitives = result.isOk() && result.value.toPrimitives();

      expect(primitives).toEqual(validProps);
    });
  });
});

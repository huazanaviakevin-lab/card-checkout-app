import {
  buildProduct,
  InMemoryProductRepository,
} from './product.test-helpers';

describe('InMemoryProductRepository.decreaseStock', () => {
  const headphones = buildProduct({ stock: 5 });
  const speaker = buildProduct({
    id: '0b9d6c1a-2e3f-4a5b-8c7d-6e5f4a3b2c1d',
    stock: 1,
  });

  it('changes no product when one of them runs short', async () => {
    const products = new InMemoryProductRepository([headphones, speaker]);

    const changed = await products.decreaseStock([
      { productId: headphones.id, quantity: 2 },
      { productId: speaker.id, quantity: 2 },
    ]);

    expect(changed).toBe(false);
    expect(products.items.map((p) => p.stock)).toEqual([5, 1]);
  });

  it('fails for an unknown product', async () => {
    const products = new InMemoryProductRepository([headphones]);

    expect(
      await products.decreaseStock([{ productId: 'missing', quantity: 1 }]),
    ).toBe(false);
  });
});

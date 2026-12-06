import { productImageUrl } from './product-image';

describe('productImageUrl', () => {
  it('points to the image endpoint of the API', () => {
    expect(productImageUrl('abc')).toBe(
      'http://api.test/api/v1/products/abc/image',
    );
  });
});

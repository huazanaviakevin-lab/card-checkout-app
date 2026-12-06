import {
  invalidProduct,
  productNotFound,
  productRepositoryError,
} from './product.errors';

describe('product errors', () => {
  it('builds a not found error', () => {
    expect(productNotFound('abc')).toEqual({
      type: 'PRODUCT_NOT_FOUND',
      productId: 'abc',
    });
  });

  it('builds an invalid product error', () => {
    expect(invalidProduct('bad price')).toEqual({
      type: 'INVALID_PRODUCT',
      reason: 'bad price',
    });
  });

  it('builds a repository error', () => {
    const cause = new Error('db down');
    expect(productRepositoryError(cause)).toEqual({
      type: 'PRODUCT_REPOSITORY_ERROR',
      cause,
    });
  });
});

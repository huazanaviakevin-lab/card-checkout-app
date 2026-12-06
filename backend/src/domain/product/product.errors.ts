export type ProductError =
  | { type: 'PRODUCT_NOT_FOUND'; productId: string }
  | { type: 'INVALID_PRODUCT'; reason: string }
  | { type: 'PRODUCT_REPOSITORY_ERROR'; cause: unknown };

export const productNotFound = (productId: string): ProductError => ({
  type: 'PRODUCT_NOT_FOUND',
  productId,
});

export const invalidProduct = (reason: string): ProductError => ({
  type: 'INVALID_PRODUCT',
  reason,
});

export const productRepositoryError = (cause: unknown): ProductError => ({
  type: 'PRODUCT_REPOSITORY_ERROR',
  cause,
});

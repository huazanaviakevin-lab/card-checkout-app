import {
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  invalidProduct,
  productNotFound,
  productRepositoryError,
} from '../../../domain/product/product.errors';
import { toProductHttpException } from './product-error.mapper';

describe('toProductHttpException', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('maps PRODUCT_NOT_FOUND to 404', () => {
    const exception = toProductHttpException(productNotFound('abc'));

    expect(exception).toBeInstanceOf(NotFoundException);
    expect(exception.message).toBe('Product abc not found');
  });

  it.each([
    ['INVALID_PRODUCT', invalidProduct('bad row')],
    ['PRODUCT_REPOSITORY_ERROR', productRepositoryError(new Error('db'))],
  ])('maps %s to 500 with a generic message', (_type, error) => {
    const exception = toProductHttpException(error);

    expect(exception).toBeInstanceOf(InternalServerErrorException);
    expect(exception.message).toBe('Could not load products');
  });
});

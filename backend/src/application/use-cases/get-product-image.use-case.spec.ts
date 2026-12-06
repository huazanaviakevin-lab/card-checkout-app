import { ProductRepository } from '../ports/product.repository';
import { GetProductImageUseCase } from './get-product-image.use-case';
import {
  buildProduct,
  InMemoryProductRepository,
  PRODUCT_IMAGE,
} from './product.test-helpers';

const product = buildProduct();

describe('GetProductImageUseCase', () => {
  it('returns the stored image', async () => {
    const useCase = new GetProductImageUseCase(
      new InMemoryProductRepository([product]),
    );

    const result = await useCase.execute(product.id);

    expect(result.isOk() && result.value).toEqual(PRODUCT_IMAGE);
  });

  it('fails with PRODUCT_NOT_FOUND when the product does not exist', async () => {
    const useCase = new GetProductImageUseCase(new InMemoryProductRepository());

    const result = await useCase.execute(product.id);

    expect(result.isErr() && result.error).toEqual({
      type: 'PRODUCT_NOT_FOUND',
      productId: product.id,
    });
  });

  it('fails with a repository error when the storage fails', async () => {
    const cause = new Error('db down');
    const repository: ProductRepository = {
      findAll: jest.fn(),
      findById: jest.fn(),
      findImage: jest.fn().mockRejectedValue(cause),
      decreaseStock: jest.fn(),
    };

    const result = await new GetProductImageUseCase(repository).execute(
      product.id,
    );

    expect(result.isErr() && result.error).toEqual({
      type: 'PRODUCT_REPOSITORY_ERROR',
      cause,
    });
  });
});

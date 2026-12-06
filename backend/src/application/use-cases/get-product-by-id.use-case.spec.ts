import { ProductRepository } from '../ports/product.repository';
import { GetProductByIdUseCase } from './get-product-by-id.use-case';
import {
  buildProduct,
  InMemoryProductRepository,
} from './product.test-helpers';

describe('GetProductByIdUseCase', () => {
  const product = buildProduct();
  const useCase = new GetProductByIdUseCase(
    new InMemoryProductRepository([product]),
  );

  it('returns the product when it exists', async () => {
    const result = await useCase.execute(product.id);

    expect(result.isOk() && result.value).toBe(product);
  });

  it('fails with PRODUCT_NOT_FOUND when it does not exist', async () => {
    const missingId = '00000000-0000-4000-8000-000000000000';

    const result = await useCase.execute(missingId);

    expect(result.isErr() && result.error).toEqual({
      type: 'PRODUCT_NOT_FOUND',
      productId: missingId,
    });
  });

  it('fails with a repository error when the storage fails', async () => {
    const cause = new Error('connection lost');
    const failing: ProductRepository = {
      findAll: jest.fn(),
      findById: jest.fn().mockRejectedValue(cause),
      findImage: jest.fn(),
      decreaseStock: jest.fn(),
    };

    const result = await new GetProductByIdUseCase(failing).execute(product.id);

    expect(result.isErr() && result.error).toEqual({
      type: 'PRODUCT_REPOSITORY_ERROR',
      cause,
    });
  });
});

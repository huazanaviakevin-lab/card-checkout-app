import { ProductRepository } from '../ports/product.repository';
import { GetProductsUseCase } from './get-products.use-case';
import {
  buildProduct,
  InMemoryProductRepository,
} from './product.test-helpers';

describe('GetProductsUseCase', () => {
  it('returns every product', async () => {
    const headphones = buildProduct();
    const mouse = buildProduct({
      id: '0b9d6c1a-2e3f-4a5b-8c7d-6e5f4a3b2c1d',
      name: 'Mouse',
    });
    const useCase = new GetProductsUseCase(
      new InMemoryProductRepository([headphones, mouse]),
    );

    const result = await useCase.execute();

    expect(result.isOk() && result.value).toEqual([headphones, mouse]);
  });

  it('returns an empty list when there are no products', async () => {
    const useCase = new GetProductsUseCase(new InMemoryProductRepository());

    const result = await useCase.execute();

    expect(result.isOk() && result.value).toEqual([]);
  });

  it('fails with a repository error when the storage fails', async () => {
    const cause = new Error('connection lost');
    const failing: ProductRepository = {
      findAll: jest.fn().mockRejectedValue(cause),
      findById: jest.fn(),
      findImage: jest.fn(),
      decreaseStock: jest.fn(),
    };

    const result = await new GetProductsUseCase(failing).execute();

    expect(result.isErr() && result.error).toEqual({
      type: 'PRODUCT_REPOSITORY_ERROR',
      cause,
    });
  });
});

import type { HttpClient } from '../../shared/api/http-client';
import { PRODUCTS } from '../../test/render';
import { createProductsApi } from './products.api';

describe('createProductsApi', () => {
  it('reads the products from GET /products', async () => {
    const http: HttpClient = {
      get: jest.fn().mockResolvedValue(PRODUCTS),
      post: jest.fn(),
    };

    const products = await createProductsApi(http).getProducts();

    expect(http.get).toHaveBeenCalledWith('/products');
    expect(products).toBe(PRODUCTS);
  });
});

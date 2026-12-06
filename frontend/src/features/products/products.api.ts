import type { HttpClient } from '../../shared/api/http-client';
import type { Product } from './product';

/** Port used by the products slice; the HTTP adapter is below. */
export interface ProductsApi {
  getProducts(): Promise<Product[]>;
}

export const createProductsApi = (http: HttpClient): ProductsApi => ({
  getProducts: () => http.get<Product[]>('/products'),
});

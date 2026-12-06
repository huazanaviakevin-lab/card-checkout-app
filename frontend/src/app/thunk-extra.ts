import type { ProductsApi } from '../features/products/products.api';

/** Adapters injected into every thunk, so tests can replace them. */
export interface ThunkExtra {
  productsApi: ProductsApi;
}

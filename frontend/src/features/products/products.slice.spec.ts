import { createAppStore } from '../../app/store';
import { fakeExtra, PRODUCTS } from '../../test/render';
import {
  selectProducts,
  selectProductsError,
  selectProductsStatus,
} from './products.selectors';
import { fetchProducts, initialProductsState } from './products.slice';

describe('products slice', () => {
  it('starts idle and empty', () => {
    const store = createAppStore(fakeExtra());

    expect(store.getState().products).toEqual(initialProductsState);
  });

  it('loads the products through the injected API', async () => {
    const store = createAppStore(fakeExtra());

    const pending = store.dispatch(fetchProducts());
    expect(selectProductsStatus(store.getState())).toBe('loading');
    await pending;

    expect(selectProductsStatus(store.getState())).toBe('succeeded');
    expect(selectProducts(store.getState())).toEqual(PRODUCTS);
    expect(selectProductsError(store.getState())).toBeNull();
  });

  it('stores the error message when the request fails', async () => {
    const store = createAppStore(
      fakeExtra({
        productsApi: {
          getProducts: jest.fn().mockRejectedValue(new Error('Sin conexión')),
        },
      }),
    );

    await store.dispatch(fetchProducts());

    expect(selectProductsStatus(store.getState())).toBe('failed');
    expect(selectProductsError(store.getState())).toBe('Sin conexión');
  });

  it('uses a generic message when the failure is not an Error', async () => {
    const store = createAppStore(
      fakeExtra({
        productsApi: { getProducts: jest.fn().mockRejectedValue('boom') },
      }),
    );

    await store.dispatch(fetchProducts());

    expect(selectProductsError(store.getState())).toBe('Error inesperado');
  });

  it('does not start a second request while one is loading', async () => {
    const extra = fakeExtra();
    const store = createAppStore(extra);

    await Promise.all([
      store.dispatch(fetchProducts()),
      store.dispatch(fetchProducts()),
    ]);

    expect(extra.productsApi.getProducts).toHaveBeenCalledTimes(1);
  });
});

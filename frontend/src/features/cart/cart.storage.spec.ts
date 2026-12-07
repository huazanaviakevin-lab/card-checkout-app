import { createAppStore } from '../../app/store';
import { fakeExtra } from '../../test/render';
import { itemAdded, itemRemoved } from './cart.slice';
import {
  CART_STORAGE_KEY,
  loadCart,
  persistCart,
  saveCart,
} from './cart.storage';

const storageWith = (value: string | null) =>
  ({
    getItem: jest.fn().mockReturnValue(value),
    setItem: jest.fn(),
  }) as unknown as Storage;

describe('cart storage', () => {
  beforeEach(() => localStorage.clear());

  it('restores a saved cart', () => {
    saveCart(localStorage, {
      items: [
        { productId: 'p1', quantity: 2 },
        { productId: 'p2', quantity: 1 },
      ],
    });

    expect(loadCart(localStorage)).toEqual({
      items: [
        { productId: 'p1', quantity: 2 },
        { productId: 'p2', quantity: 1 },
      ],
    });
  });

  it('has nothing to restore when no cart was saved', () => {
    expect(loadCart(localStorage)).toBeUndefined();
    expect(loadCart(undefined)).toBeUndefined();
  });

  it.each([
    ['broken JSON', '{items:'],
    ['no item list', JSON.stringify({ items: 'p1' })],
    ['a null value', 'null'],
  ])('ignores %s', (_, raw) => {
    expect(loadCart(storageWith(raw))).toBeUndefined();
  });

  it('drops tampered or repeated items and keeps only id and quantity', () => {
    const raw = JSON.stringify({
      items: [
        { productId: 'p1', quantity: 2, price: 1 },
        { productId: 'p1', quantity: 3 },
        { productId: 'p2', quantity: 0 },
        { productId: 'p3', quantity: 11 },
        { productId: 'p4', quantity: 1.5 },
        { productId: '', quantity: 1 },
        { productId: 5, quantity: 1 },
        null,
        'p6',
      ],
    });

    expect(loadCart(storageWith(raw))).toEqual({
      items: [{ productId: 'p1', quantity: 2 }],
    });
  });

  it('keeps at most 20 products', () => {
    const items = Array.from({ length: 25 }, (_, i) => ({
      productId: `p${i}`,
      quantity: 1,
    }));

    expect(
      loadCart(storageWith(JSON.stringify({ items })))?.items,
    ).toHaveLength(20);
  });

  it('keeps working when the storage cannot be written', () => {
    const storage = storageWith(null);
    jest.mocked(storage.setItem).mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });

    expect(() => saveCart(storage, { items: [] })).not.toThrow();
  });

  it('saves the cart each time it changes and only then', () => {
    const store = createAppStore(fakeExtra());
    const storage = storageWith(null);
    const unsubscribe = persistCart(store, storage);

    store.dispatch(itemAdded({ productId: 'p1', stock: 5 }));
    store.dispatch({ type: 'unrelated/action' });
    store.dispatch(itemRemoved('p1'));
    unsubscribe();
    store.dispatch(itemAdded({ productId: 'p2', stock: 5 }));

    expect(storage.setItem).toHaveBeenCalledTimes(2);
    expect(storage.setItem).toHaveBeenLastCalledWith(
      CART_STORAGE_KEY,
      JSON.stringify({ items: [] }),
    );
  });
});

import type { AppStore } from '../../app/store';
import {
  MAX_QUANTITY_PER_PRODUCT,
  type CartItem,
  type CartState,
} from './cart.slice';

export const CART_STORAGE_KEY = 'checkout.cart.v1';
const MAX_STORED_ITEMS = 20;

const isCartItem = (value: unknown): value is CartItem => {
  if (typeof value !== 'object' || value === null) return false;
  const { productId, quantity } = value as Record<string, unknown>;
  return (
    typeof productId === 'string' &&
    productId.length > 0 &&
    Number.isInteger(quantity) &&
    (quantity as number) >= 1 &&
    (quantity as number) <= MAX_QUANTITY_PER_PRODUCT
  );
};

/** Reads the saved cart; anything missing, broken or tampered with is dropped. */
export const loadCart = (
  storage: Storage | undefined,
): CartState | undefined => {
  try {
    const raw = storage?.getItem(CART_STORAGE_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as { items?: unknown };
    if (!Array.isArray(parsed.items)) return undefined;
    const seen = new Set<string>();
    const items = parsed.items
      .filter(isCartItem)
      .filter(({ productId }) => !seen.has(productId) && seen.add(productId))
      .slice(0, MAX_STORED_ITEMS)
      .map(({ productId, quantity }) => ({ productId, quantity }));
    return { items };
  } catch {
    return undefined;
  }
};

export const saveCart = (storage: Storage | undefined, cart: CartState) => {
  try {
    storage?.setItem(CART_STORAGE_KEY, JSON.stringify({ items: cart.items }));
  } catch {
    // Storage full or blocked (private mode): the cart just won't survive a refresh.
  }
};

/** Saves the cart every time it changes. Returns the unsubscribe function. */
export const persistCart = (store: AppStore, storage: Storage | undefined) => {
  let last = store.getState().cart;
  return store.subscribe(() => {
    const { cart } = store.getState();
    if (cart === last) return;
    last = cart;
    saveCart(storage, cart);
  });
};

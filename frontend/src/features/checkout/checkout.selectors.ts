import type { RootState } from '../../app/store';
import { MAX_QUANTITY_PER_PURCHASE } from './checkout.slice';

export const selectCheckout = (state: RootState) => state.checkout;
export const selectCheckoutStep = (state: RootState) => state.checkout.step;

export const selectCheckoutProduct = (state: RootState) =>
  state.products.items.find((p) => p.id === state.checkout.productId) ?? null;

export const selectMaxQuantity = (state: RootState): number =>
  Math.min(selectCheckoutProduct(state)?.stock ?? 0, MAX_QUANTITY_PER_PURCHASE);

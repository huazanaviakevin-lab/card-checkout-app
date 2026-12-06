import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '../../app/store';
import { selectCartSubtotal } from '../cart/cart.selectors';

export interface CheckoutTotals {
  subtotal: number;
  baseFee: number;
  deliveryFee: number;
  total: number;
}

export const selectCheckout = (state: RootState) => state.checkout;
export const selectCheckoutStep = (state: RootState) => state.checkout.step;
export const selectCheckoutFees = (state: RootState) => state.checkout.fees;

/** Null until the fees are known. The fees are charged once per purchase. */
export const selectCheckoutTotals = createSelector(
  [selectCartSubtotal, selectCheckoutFees],
  (subtotal, fees): CheckoutTotals | null =>
    fees && {
      subtotal,
      baseFee: fees.baseFee,
      deliveryFee: fees.deliveryFee,
      total: subtotal + fees.baseFee + fees.deliveryFee,
    },
);

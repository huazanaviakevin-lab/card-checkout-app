import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { CardBrand } from './card';

export const MAX_QUANTITY_PER_PURCHASE = 10;

export type CheckoutStep = 'catalog' | 'form' | 'summary';

export interface DeliveryInfo {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  department: string;
}

/** What the summary shows about the card. The full number is never kept. */
export interface CardSummary {
  brand: CardBrand;
  lastFour: string;
  holder: string;
  installments: number;
}

export interface CheckoutState {
  step: CheckoutStep;
  productId: string | null;
  quantity: number;
  delivery: DeliveryInfo | null;
  card: CardSummary | null;
}

export const initialCheckoutState: CheckoutState = {
  step: 'catalog',
  productId: null,
  quantity: 1,
  delivery: null,
  card: null,
};

const clampQuantity = (quantity: number): number =>
  Math.min(Math.max(Math.trunc(quantity), 1), MAX_QUANTITY_PER_PURCHASE);

const checkoutSlice = createSlice({
  name: 'checkout',
  initialState: initialCheckoutState,
  reducers: {
    checkoutStarted(state, action: PayloadAction<string>) {
      state.step = 'form';
      state.productId = action.payload;
      state.quantity = 1;
      state.card = null;
    },
    quantityChanged(state, action: PayloadAction<number>) {
      state.quantity = clampQuantity(action.payload);
    },
    checkoutFormSubmitted(
      state,
      action: PayloadAction<{ delivery: DeliveryInfo; card: CardSummary }>,
    ) {
      state.step = 'summary';
      state.delivery = action.payload.delivery;
      state.card = action.payload.card;
    },
    checkoutClosed(state) {
      state.step = 'catalog';
      state.productId = null;
      state.quantity = 1;
      state.card = null;
    },
  },
});

export const {
  checkoutStarted,
  quantityChanged,
  checkoutFormSubmitted,
  checkoutClosed,
} = checkoutSlice.actions;

export const checkoutReducer = checkoutSlice.reducer;

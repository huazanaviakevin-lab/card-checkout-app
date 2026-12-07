import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { checkoutClosed } from '../checkout/checkout.slice';
import type { AcceptanceTokens, PaymentTransaction } from './payment.api';

export type PaymentStatus = 'idle' | 'processing' | 'finished' | 'failed';

export interface PaymentState {
  /** Card token from the provider; the card number never reaches the store. */
  cardToken: string | null;
  acceptance: AcceptanceTokens | null;
  tokenizing: boolean;
  tokenError: string | null;
  status: PaymentStatus;
  /** Known as soon as the payment starts, before the API answers. */
  transactionId: string | null;
  transaction: PaymentTransaction | null;
  error: string | null;
}

export const initialPaymentState: PaymentState = {
  cardToken: null,
  acceptance: null,
  tokenizing: false,
  tokenError: null,
  status: 'idle',
  transactionId: null,
  transaction: null,
  error: null,
};

const paymentSlice = createSlice({
  name: 'payment',
  initialState: initialPaymentState,
  reducers: {
    cardTokenRequested(state) {
      state.tokenizing = true;
      state.tokenError = null;
    },
    cardTokenized(
      state,
      action: PayloadAction<{
        cardToken: string;
        acceptance: AcceptanceTokens;
      }>,
    ) {
      state.tokenizing = false;
      state.cardToken = action.payload.cardToken;
      state.acceptance = action.payload.acceptance;
    },
    cardTokenFailed(state, action: PayloadAction<string>) {
      state.tokenizing = false;
      state.tokenError = action.payload;
    },
    paymentStarted(state, action: PayloadAction<string>) {
      state.status = 'processing';
      state.transactionId = action.payload;
      state.transaction = null;
      state.error = null;
    },
    /** The tokens are single use: once a transaction exists they are dropped. */
    paymentUpdated(state, action: PayloadAction<PaymentTransaction>) {
      state.transaction = action.payload;
      state.transactionId = action.payload.id;
      state.cardToken = null;
      state.acceptance = null;
      state.status =
        action.payload.status === 'PENDING' ? 'processing' : 'finished';
    },
    /** Stops waiting while the provider still has the payment as PENDING. */
    paymentPollingStopped(state) {
      state.status = 'finished';
    },
    paymentFailed(state, action: PayloadAction<string>) {
      state.status = 'failed';
      state.error = action.payload;
      state.transactionId = null;
      state.cardToken = null;
      state.acceptance = null;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(checkoutClosed, () => initialPaymentState);
  },
});

export const {
  cardTokenRequested,
  cardTokenized,
  cardTokenFailed,
  paymentStarted,
  paymentUpdated,
  paymentPollingStopped,
  paymentFailed,
} = paymentSlice.actions;

export const paymentReducer = paymentSlice.reducer;

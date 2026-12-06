import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from '@reduxjs/toolkit';
import type { ThunkExtra } from '../../app/thunk-extra';
import type { RequestStatus } from '../products/products.slice';
import type { CardBrand } from './card';
import type { CheckoutFees } from './checkout.api';

export type CheckoutStep = 'catalog' | 'cart' | 'form' | 'summary' | 'result';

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
  delivery: DeliveryInfo | null;
  card: CardSummary | null;
  fees: CheckoutFees | null;
  feesStatus: RequestStatus;
  feesError: string | null;
}

export const initialCheckoutState: CheckoutState = {
  step: 'catalog',
  delivery: null,
  card: null,
  fees: null,
  feesStatus: 'idle',
  feesError: null,
};

export const fetchCheckoutFees = createAsyncThunk<
  CheckoutFees,
  void,
  { extra: ThunkExtra; rejectValue: string }
>(
  'checkout/fetchFees',
  async (_, { extra, rejectWithValue }) => {
    try {
      return await extra.checkoutApi.getFees();
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Error inesperado',
      );
    }
  },
  {
    condition: (_, { getState }) => {
      const { feesStatus } = (getState() as { checkout: CheckoutState })
        .checkout;
      return feesStatus !== 'loading' && feesStatus !== 'succeeded';
    },
  },
);

const checkoutSlice = createSlice({
  name: 'checkout',
  initialState: initialCheckoutState,
  reducers: {
    cartOpened(state) {
      state.step = 'cart';
    },
    checkoutStarted(state) {
      state.step = 'form';
    },
    checkoutFormSubmitted(
      state,
      action: PayloadAction<{ delivery: DeliveryInfo; card: CardSummary }>,
    ) {
      state.step = 'summary';
      state.delivery = action.payload.delivery;
      state.card = action.payload.card;
    },
    checkoutResultShown(state) {
      state.step = 'result';
    },
    checkoutClosed(state) {
      state.step = 'catalog';
      state.card = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCheckoutFees.pending, (state) => {
        state.feesStatus = 'loading';
        state.feesError = null;
      })
      .addCase(fetchCheckoutFees.fulfilled, (state, action) => {
        state.feesStatus = 'succeeded';
        state.fees = action.payload;
      })
      .addCase(fetchCheckoutFees.rejected, (state, action) => {
        state.feesStatus = 'failed';
        state.feesError = action.payload ?? 'Error inesperado';
      });
  },
});

export const {
  cartOpened,
  checkoutStarted,
  checkoutFormSubmitted,
  checkoutResultShown,
  checkoutClosed,
} = checkoutSlice.actions;

export const checkoutReducer = checkoutSlice.reducer;

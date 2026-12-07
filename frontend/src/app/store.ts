import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { cartReducer } from '../features/cart/cart.slice';
import { checkoutReducer } from '../features/checkout/checkout.slice';
import { paymentReducer } from '../features/payment/payment.slice';
import { productsReducer } from '../features/products/products.slice';
import type { ThunkExtra } from './thunk-extra';

export const rootReducer = combineReducers({
  products: productsReducer,
  cart: cartReducer,
  checkout: checkoutReducer,
  payment: paymentReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

export const createAppStore = (
  extra: ThunkExtra,
  preloadedState?: Partial<RootState>,
) =>
  configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({ thunk: { extraArgument: extra } }),
  });

export type AppStore = ReturnType<typeof createAppStore>;
export type AppDispatch = AppStore['dispatch'];

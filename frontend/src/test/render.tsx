import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { Provider } from 'react-redux';
import { createAppStore, type RootState } from '../app/store';
import type { ThunkExtra } from '../app/thunk-extra';
import type { Product } from '../features/products/product';
import { fakePaymentApi } from './payment';

export const PRODUCTS: Product[] = [
  {
    id: '6f1c2b0e-3a4d-4c5e-9f60-7a8b9c0d1e2f',
    name: 'Audífonos inalámbricos',
    description: 'Audífonos over-ear con Bluetooth.',
    price: 189900,
    stock: 15,
  },
  {
    id: '0b9d6c1a-2e3f-4a5b-8c7d-6e5f4a3b2c1d',
    name: 'Reloj inteligente',
    description: 'Smartwatch con GPS.',
    price: 349900,
    stock: 0,
  },
];

export const fakeExtra = (overrides: Partial<ThunkExtra> = {}): ThunkExtra => ({
  productsApi: { getProducts: jest.fn().mockResolvedValue(PRODUCTS) },
  checkoutApi: { getFees: jest.fn().mockResolvedValue(FEES) },
  paymentApi: fakePaymentApi(),
  wait: jest.fn().mockResolvedValue(undefined),
  newId: jest.fn().mockReturnValue('tx-new'),
  ...overrides,
});

export const FEES = { baseFee: 3000, deliveryFee: 10000 };

interface RenderOptions {
  extra?: ThunkExtra;
  preloadedState?: Partial<RootState>;
}

export const renderWithStore = (
  ui: ReactElement,
  { extra = fakeExtra(), preloadedState }: RenderOptions = {},
) => {
  const store = createAppStore(extra, preloadedState);
  return { store, extra, ...render(<Provider store={store}>{ui}</Provider>) };
};

import type { CheckoutApi } from '../features/checkout/checkout.api';
import type { PaymentApi } from '../features/payment/payment.api';
import type { ProductsApi } from '../features/products/products.api';

/** Adapters injected into every thunk, so tests can replace them. */
export interface ThunkExtra {
  productsApi: ProductsApi;
  checkoutApi: CheckoutApi;
  paymentApi: PaymentApi;
  wait: (ms: number) => Promise<void>;
  /** Id for a new transaction, known before the API answers. */
  newId: () => string;
}

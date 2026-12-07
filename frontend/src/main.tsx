import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { App } from './app/App';
import { createAppStore } from './app/store';
import { loadCart, persistCart } from './features/cart/cart.storage';
import {
  loadCheckout,
  persistCheckout,
} from './features/checkout/checkout.storage';
import { resumePayment } from './features/payment/payment.thunks';
import { createCheckoutApi } from './features/checkout/checkout.api';
import { createPaymentApi } from './features/payment/payment.api';
import { createProductsApi } from './features/products/products.api';
import { createHttpClient } from './shared/api/http-client';
import { env } from './shared/config/env';
import './shared/styles/global.css';

const http = createHttpClient(env.apiUrl);
const store = createAppStore(
  {
    productsApi: createProductsApi(http),
    checkoutApi: createCheckoutApi(http),
    paymentApi: createPaymentApi(http),
    wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    newId: () => crypto.randomUUID(),
  },
  {
    cart: loadCart(window.localStorage),
    ...loadCheckout(window.sessionStorage),
  },
);
persistCart(store, window.localStorage);
persistCheckout(store, window.sessionStorage);
// A payment that was in progress when the page was refreshed is followed again.
void store.dispatch(resumePayment());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
);

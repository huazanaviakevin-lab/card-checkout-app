import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { App } from './app/App';
import { createAppStore } from './app/store';
import { loadCart, persistCart } from './features/cart/cart.storage';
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
  },
  { cart: loadCart(window.localStorage) },
);
persistCart(store, window.localStorage);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
);

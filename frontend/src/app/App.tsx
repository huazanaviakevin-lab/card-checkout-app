import { CartButton } from '../features/cart/components/CartButton';
import { CartModal } from '../features/cart/components/CartModal';
import { CheckoutModal } from '../features/checkout/components/CheckoutModal';
import { CheckoutSummary } from '../features/checkout/components/CheckoutSummary';
import { PaymentResult } from '../features/payment/components/PaymentResult';
import { ProductsPage } from '../features/products/ProductsPage';
import { AppLayout } from '../shared/ui/AppLayout/AppLayout';

export function App() {
  return (
    <AppLayout actions={<CartButton />}>
      <ProductsPage />
      <CartModal />
      <CheckoutModal />
      <CheckoutSummary />
      <PaymentResult />
    </AppLayout>
  );
}

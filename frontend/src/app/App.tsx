import { CheckoutModal } from '../features/checkout/components/CheckoutModal';
import { ProductsPage } from '../features/products/ProductsPage';
import { AppLayout } from '../shared/ui/AppLayout/AppLayout';

export function App() {
  return (
    <AppLayout>
      <ProductsPage />
      <CheckoutModal />
    </AppLayout>
  );
}

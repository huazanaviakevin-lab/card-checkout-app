import { ProductsPage } from '../features/products/ProductsPage';
import { AppLayout } from '../shared/ui/AppLayout/AppLayout';

export function App() {
  return (
    <AppLayout>
      <ProductsPage />
    </AppLayout>
  );
}

import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { Alert } from '../../shared/ui/Alert/Alert';
import { Button } from '../../shared/ui/Button/Button';
import { VisuallyHidden } from '../../shared/ui/VisuallyHidden/VisuallyHidden';
import { selectCartItems } from '../cart/cart.selectors';
import { itemAdded, maxQuantityFor } from '../cart/cart.slice';
import { ProductCard } from './components/ProductCard';
import { ProductCardSkeleton } from './components/ProductCardSkeleton';
import { ProductGrid } from './components/ProductGrid';
import { ProductsHero } from './components/ProductsHero';
import {
  selectProducts,
  selectProductsError,
  selectProductsStatus,
} from './products.selectors';
import { fetchProducts } from './products.slice';
import './ProductsPage.css';

const SKELETON_CARDS = 3;

const productCount = (count: number): string =>
  count === 1 ? '1 producto' : `${count} productos`;

export function ProductsPage() {
  const dispatch = useAppDispatch();
  const products = useAppSelector(selectProducts);
  const status = useAppSelector(selectProductsStatus);
  const error = useAppSelector(selectProductsError);
  const cartItems = useAppSelector(selectCartItems);

  const quantityInCart = (productId: string): number =>
    cartItems.find((item) => item.productId === productId)?.quantity ?? 0;

  useEffect(() => {
    if (status === 'idle') {
      void dispatch(fetchProducts());
    }
  }, [dispatch, status]);

  return (
    <>
      <ProductsHero />

      <section aria-labelledby="catalog-title">
        <div className="products-page__toolbar">
          <h2 className="products-page__title" id="catalog-title">
            Catálogo
          </h2>
          {status === 'succeeded' && products.length > 0 && (
            <p className="products-page__count">
              {productCount(products.length)}
            </p>
          )}
        </div>

        {status === 'loading' && (
          <>
            <VisuallyHidden role="status">Cargando productos…</VisuallyHidden>
            <ProductGrid aria-hidden>
              {Array.from({ length: SKELETON_CARDS }, (_, index) => (
                <li key={index}>
                  <ProductCardSkeleton />
                </li>
              ))}
            </ProductGrid>
          </>
        )}

        {status === 'failed' && (
          <Alert
            tone="error"
            title="No pudimos cargar los productos"
            action={
              <Button onClick={() => void dispatch(fetchProducts())}>
                Reintentar
              </Button>
            }
          >
            <p>{error}</p>
          </Alert>
        )}

        {status === 'succeeded' && products.length === 0 && (
          <Alert title="No hay productos disponibles por ahora.">
            <p>Vuelve pronto, estamos reponiendo el inventario.</p>
          </Alert>
        )}

        {status === 'succeeded' && products.length > 0 && (
          <ProductGrid>
            {products.map((product) => (
              <li key={product.id}>
                <ProductCard
                  product={product}
                  cartQuantity={quantityInCart(product.id)}
                  maxQuantity={maxQuantityFor(product.stock)}
                  onAddToCart={({ id, stock }) =>
                    dispatch(itemAdded({ productId: id, stock }))
                  }
                />
              </li>
            ))}
          </ProductGrid>
        )}
      </section>
    </>
  );
}

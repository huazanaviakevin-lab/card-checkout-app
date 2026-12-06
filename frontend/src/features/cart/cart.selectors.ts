import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '../../app/store';
import type { Product } from '../products/product';
import { selectProducts } from '../products/products.selectors';
import { maxQuantityFor } from './cart.slice';

export interface CartLine {
  product: Product;
  quantity: number;
  maxQuantity: number;
  lineTotal: number;
}

export const selectCartItems = (state: RootState) => state.cart.items;

/** Cart items joined with their product; unknown products are skipped. */
export const selectCartLines = createSelector(
  [selectCartItems, selectProducts],
  (items, products): CartLine[] =>
    items.flatMap(({ productId, quantity }) => {
      const product = products.find((p) => p.id === productId);
      return product
        ? [
            {
              product,
              quantity,
              maxQuantity: maxQuantityFor(product.stock),
              lineTotal: product.price * quantity,
            },
          ]
        : [];
    }),
);

export const selectCartCount = (state: RootState): number =>
  state.cart.items.reduce((count, item) => count + item.quantity, 0);

export const selectCartSubtotal = createSelector([selectCartLines], (lines) =>
  lines.reduce((sum, line) => sum + line.lineTotal, 0),
);

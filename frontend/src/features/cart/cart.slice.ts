import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { paymentUpdated } from '../payment/payment.slice';
import { fetchProducts } from '../products/products.slice';

export const MAX_QUANTITY_PER_PRODUCT = 10;

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface CartState {
  items: CartItem[];
}

export const initialCartState: CartState = { items: [] };

/** `stock` caps the quantity together with the per-product limit. */
export const maxQuantityFor = (stock: number): number =>
  Math.max(Math.min(stock, MAX_QUANTITY_PER_PRODUCT), 0);

const clamp = (quantity: number, stock: number): number =>
  Math.min(Math.max(Math.trunc(quantity), 1), maxQuantityFor(stock));

const cartSlice = createSlice({
  name: 'cart',
  initialState: initialCartState,
  reducers: {
    itemAdded(
      state,
      action: PayloadAction<{ productId: string; stock: number }>,
    ) {
      const { productId, stock } = action.payload;
      if (maxQuantityFor(stock) === 0) return;
      const item = state.items.find((i) => i.productId === productId);
      if (item) {
        item.quantity = clamp(item.quantity + 1, stock);
      } else {
        state.items.push({ productId, quantity: 1 });
      }
    },
    itemQuantityChanged(
      state,
      action: PayloadAction<{
        productId: string;
        quantity: number;
        stock: number;
      }>,
    ) {
      const { productId, quantity, stock } = action.payload;
      const item = state.items.find((i) => i.productId === productId);
      if (item) item.quantity = clamp(quantity, stock);
    },
    itemRemoved(state, action: PayloadAction<string>) {
      state.items = state.items.filter((i) => i.productId !== action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(paymentUpdated, (state, action) => {
        if (action.payload.status === 'APPROVED') state.items = [];
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        // A cart restored after a refresh may point to products that ran out.
        state.items = state.items.flatMap((item) => {
          const product = action.payload.find((p) => p.id === item.productId);
          const max = product ? maxQuantityFor(product.stock) : 0;
          return max === 0
            ? []
            : [{ ...item, quantity: Math.min(item.quantity, max) }];
        });
      });
  },
});

export const { itemAdded, itemQuantityChanged, itemRemoved } =
  cartSlice.actions;

export const cartReducer = cartSlice.reducer;

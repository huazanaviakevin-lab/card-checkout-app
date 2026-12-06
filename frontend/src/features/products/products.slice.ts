import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { ThunkExtra } from '../../app/thunk-extra';
import type { Product } from './product';

export type RequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

export interface ProductsState {
  items: Product[];
  status: RequestStatus;
  error: string | null;
}

export const initialProductsState: ProductsState = {
  items: [],
  status: 'idle',
  error: null,
};

export const fetchProducts = createAsyncThunk<
  Product[],
  void,
  { extra: ThunkExtra; rejectValue: string }
>(
  'products/fetchAll',
  async (_, { extra, rejectWithValue }) => {
    try {
      return await extra.productsApi.getProducts();
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Error inesperado',
      );
    }
  },
  {
    condition: (_, { getState }) =>
      (getState() as { products: ProductsState }).products.status !== 'loading',
  },
);

const productsSlice = createSlice({
  name: 'products',
  initialState: initialProductsState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? 'Error inesperado';
      });
  },
});

export const productsReducer = productsSlice.reducer;

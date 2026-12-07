import { createAppStore } from '../../app/store';
import { fakeExtra, PRODUCTS } from '../../test/render';
import { fetchProducts } from '../products/products.slice';
import {
  selectCartCount,
  selectCartItems,
  selectCartLines,
  selectCartSubtotal,
} from './cart.selectors';
import {
  cartReducer,
  initialCartState,
  itemAdded,
  itemQuantityChanged,
  itemRemoved,
  maxQuantityFor,
  type CartState,
} from './cart.slice';

const withItems = (...items: CartState['items']): CartState => ({ items });

describe('cart slice', () => {
  it.each([
    [15, 10],
    [3, 3],
    [0, 0],
    [-1, 0],
  ])('allows up to %p units with a stock of %p', (stock, expected) => {
    expect(maxQuantityFor(stock)).toBe(expected);
  });

  it('adds a new product with one unit', () => {
    const state = cartReducer(
      initialCartState,
      itemAdded({ productId: 'p1', stock: 5 }),
    );

    expect(state.items).toEqual([{ productId: 'p1', quantity: 1 }]);
  });

  it('adds one more unit of a product already in the cart', () => {
    const state = cartReducer(
      withItems({ productId: 'p1', quantity: 2 }),
      itemAdded({ productId: 'p1', stock: 5 }),
    );

    expect(state.items).toEqual([{ productId: 'p1', quantity: 3 }]);
  });

  it('never goes above the stock', () => {
    const state = cartReducer(
      withItems({ productId: 'p1', quantity: 2 }),
      itemAdded({ productId: 'p1', stock: 2 }),
    );

    expect(state.items[0].quantity).toBe(2);
  });

  it('ignores a product without stock', () => {
    expect(
      cartReducer(initialCartState, itemAdded({ productId: 'p1', stock: 0 })),
    ).toEqual(initialCartState);
  });

  it.each([
    [4, 4],
    [0, 1],
    [25, 10],
    [2.7, 2],
  ])('sets the quantity %p as %p', (quantity, expected) => {
    const state = cartReducer(
      withItems({ productId: 'p1', quantity: 1 }),
      itemQuantityChanged({ productId: 'p1', quantity, stock: 15 }),
    );

    expect(state.items[0].quantity).toBe(expected);
  });

  it('ignores a quantity change for a product not in the cart', () => {
    const cart = withItems({ productId: 'p1', quantity: 1 });

    expect(
      cartReducer(
        cart,
        itemQuantityChanged({ productId: 'p2', quantity: 3, stock: 5 }),
      ),
    ).toEqual(cart);
  });

  it('removes a product', () => {
    const state = cartReducer(
      withItems(
        { productId: 'p1', quantity: 1 },
        { productId: 'p2', quantity: 2 },
      ),
      itemRemoved('p1'),
    );

    expect(state.items).toEqual([{ productId: 'p2', quantity: 2 }]);
  });

  it('fits a restored cart to the stock when the products arrive', () => {
    const [inStock, soldOut] = PRODUCTS;
    const state = cartReducer(
      withItems(
        { productId: inStock.id, quantity: 9 },
        { productId: soldOut.id, quantity: 1 },
        { productId: 'gone', quantity: 2 },
      ),
      fetchProducts.fulfilled(
        [{ ...inStock, stock: 4 }, soldOut],
        'request-id',
      ),
    );

    expect(state.items).toEqual([{ productId: inStock.id, quantity: 4 }]);
  });
});

describe('cart selectors', () => {
  const [headphones] = PRODUCTS;
  const state = createAppStore(fakeExtra(), {
    products: { items: PRODUCTS, status: 'succeeded', error: null },
    cart: withItems(
      { productId: headphones.id, quantity: 2 },
      { productId: 'missing', quantity: 1 },
    ),
  }).getState();

  it('joins the items with their products and skips unknown ones', () => {
    expect(selectCartLines(state)).toEqual([
      {
        product: headphones,
        quantity: 2,
        maxQuantity: 10,
        lineTotal: 379800,
      },
    ]);
  });

  it('counts the units and adds up the subtotal', () => {
    expect(selectCartItems(state)).toHaveLength(2);
    expect(selectCartCount(state)).toBe(3);
    expect(selectCartSubtotal(state)).toBe(379800);
  });
});

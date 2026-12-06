import { createAppStore } from '../../app/store';
import { fakeExtra, PRODUCTS } from '../../test/render';
import {
  checkoutClosed,
  checkoutFormSubmitted,
  checkoutReducer,
  checkoutStarted,
  initialCheckoutState,
  quantityChanged,
  type CardSummary,
  type DeliveryInfo,
} from './checkout.slice';
import {
  selectCheckoutProduct,
  selectCheckoutStep,
  selectMaxQuantity,
} from './checkout.selectors';

const delivery: DeliveryInfo = {
  fullName: 'Ana Gómez',
  email: 'ana@example.com',
  phone: '3001234567',
  address: 'Calle 26 # 68-35',
  city: 'Bogotá',
  department: 'Cundinamarca',
};
const card: CardSummary = {
  brand: 'VISA',
  lastFour: '4242',
  holder: 'ANA GOMEZ',
  installments: 1,
};

describe('checkout slice', () => {
  it('opens the form for a product with one unit', () => {
    const state = checkoutReducer(
      { ...initialCheckoutState, quantity: 4 },
      checkoutStarted('p1'),
    );

    expect(state).toMatchObject({ step: 'form', productId: 'p1', quantity: 1 });
  });

  it.each([
    [3, 3],
    [0, 1],
    [25, 10],
    [2.7, 2],
  ])('sets the quantity %p as %p', (requested, expected) => {
    expect(
      checkoutReducer(initialCheckoutState, quantityChanged(requested))
        .quantity,
    ).toBe(expected);
  });

  it('keeps the delivery and card summary when the form is submitted', () => {
    const state = checkoutReducer(
      checkoutReducer(initialCheckoutState, checkoutStarted('p1')),
      checkoutFormSubmitted({ delivery, card }),
    );

    expect(state).toMatchObject({ step: 'summary', delivery, card });
  });

  it('goes back to the catalog and forgets the card when closed, keeping the delivery', () => {
    const submitted = checkoutReducer(
      { ...initialCheckoutState, productId: 'p1', step: 'form' },
      checkoutFormSubmitted({ delivery, card }),
    );

    expect(checkoutReducer(submitted, checkoutClosed())).toEqual({
      ...initialCheckoutState,
      delivery,
    });
  });
});

describe('checkout selectors', () => {
  const [available, soldOut] = PRODUCTS;
  const storeWith = (productId: string) => {
    const store = createAppStore(fakeExtra(), {
      products: { items: PRODUCTS, status: 'succeeded', error: null },
    });
    store.dispatch(checkoutStarted(productId));
    return store.getState();
  };

  it('finds the product being bought', () => {
    const state = storeWith(available.id);

    expect(selectCheckoutStep(state)).toBe('form');
    expect(selectCheckoutProduct(state)).toEqual(available);
  });

  it('limits the quantity to the stock and the purchase maximum', () => {
    expect(selectMaxQuantity(storeWith(available.id))).toBe(10);
    expect(selectMaxQuantity(storeWith(soldOut.id))).toBe(0);
  });

  it('has no product when the id is unknown', () => {
    const state = storeWith('missing');

    expect(selectCheckoutProduct(state)).toBeNull();
    expect(selectMaxQuantity(state)).toBe(0);
  });
});

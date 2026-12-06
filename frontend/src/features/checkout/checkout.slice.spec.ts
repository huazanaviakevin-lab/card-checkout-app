import { createAppStore } from '../../app/store';
import { CARD, DELIVERY } from '../../test/checkout';
import { FEES, fakeExtra, PRODUCTS } from '../../test/render';
import { selectCheckoutStep, selectCheckoutTotals } from './checkout.selectors';
import {
  cartOpened,
  checkoutClosed,
  checkoutFormSubmitted,
  checkoutReducer,
  checkoutStarted,
  fetchCheckoutFees,
  initialCheckoutState,
} from './checkout.slice';

describe('checkout slice', () => {
  it('moves between the cart, the form and the summary', () => {
    let state = checkoutReducer(initialCheckoutState, cartOpened());
    expect(state.step).toBe('cart');

    state = checkoutReducer(state, checkoutStarted());
    expect(state.step).toBe('form');

    state = checkoutReducer(
      state,
      checkoutFormSubmitted({ delivery: DELIVERY, card: CARD }),
    );
    expect(state).toMatchObject({
      step: 'summary',
      delivery: DELIVERY,
      card: CARD,
    });
  });

  it('goes back to the catalog and forgets the card when closed, keeping the delivery', () => {
    const submitted = checkoutReducer(
      initialCheckoutState,
      checkoutFormSubmitted({ delivery: DELIVERY, card: CARD }),
    );

    expect(checkoutReducer(submitted, checkoutClosed())).toEqual({
      ...initialCheckoutState,
      delivery: DELIVERY,
    });
  });
});

describe('fetchCheckoutFees', () => {
  it('stores the fees', async () => {
    const store = createAppStore(fakeExtra());

    await store.dispatch(fetchCheckoutFees());

    expect(store.getState().checkout).toMatchObject({
      fees: FEES,
      feesStatus: 'succeeded',
      feesError: null,
    });
  });

  it('does not ask again once the fees are loaded', async () => {
    const extra = fakeExtra();
    const store = createAppStore(extra);

    await store.dispatch(fetchCheckoutFees());
    await store.dispatch(fetchCheckoutFees());

    expect(extra.checkoutApi.getFees).toHaveBeenCalledTimes(1);
  });

  it('keeps the error message when the request fails', async () => {
    const store = createAppStore(
      fakeExtra({
        checkoutApi: {
          getFees: jest.fn().mockRejectedValue(new Error('caído')),
        },
      }),
    );

    await store.dispatch(fetchCheckoutFees());

    expect(store.getState().checkout).toMatchObject({
      feesStatus: 'failed',
      feesError: 'caído',
    });
  });

  it('uses a generic message for unknown errors', async () => {
    const store = createAppStore(
      fakeExtra({
        checkoutApi: { getFees: jest.fn().mockRejectedValue('boom') },
      }),
    );

    await store.dispatch(fetchCheckoutFees());

    expect(store.getState().checkout.feesError).toBe('Error inesperado');
  });
});

describe('checkout selectors', () => {
  const [headphones] = PRODUCTS;
  const stateWith = (fees: typeof FEES | null) =>
    createAppStore(fakeExtra(), {
      products: { items: PRODUCTS, status: 'succeeded', error: null },
      cart: { items: [{ productId: headphones.id, quantity: 2 }] },
      checkout: { ...initialCheckoutState, step: 'summary', fees },
    }).getState();

  it('has no totals until the fees are known', () => {
    expect(selectCheckoutTotals(stateWith(null))).toBeNull();
  });

  it('adds the fees once to the cart subtotal', () => {
    const state = stateWith(FEES);

    expect(selectCheckoutStep(state)).toBe('summary');
    expect(selectCheckoutTotals(state)).toEqual({
      subtotal: 379800,
      baseFee: 3000,
      deliveryFee: 10000,
      total: 392800,
    });
  });
});

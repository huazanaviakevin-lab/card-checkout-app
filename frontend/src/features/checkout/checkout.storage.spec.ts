import { createAppStore } from '../../app/store';
import { CARD, DELIVERY } from '../../test/checkout';
import { transactionWith } from '../../test/payment';
import { fakeExtra } from '../../test/render';
import {
  initialPaymentState,
  paymentStarted,
  paymentUpdated,
} from '../payment/payment.slice';
import {
  cartOpened,
  checkoutFormSubmitted,
  checkoutStarted,
  initialCheckoutState,
} from './checkout.slice';
import {
  CHECKOUT_STORAGE_KEY,
  loadCheckout,
  persistCheckout,
  saveCheckout,
} from './checkout.storage';

const storageWith = (value: unknown) =>
  ({
    getItem: jest
      .fn()
      .mockReturnValue(
        typeof value === 'string' ? value : JSON.stringify(value),
      ),
    setItem: jest.fn(),
  }) as unknown as Storage;

describe('checkout storage', () => {
  beforeEach(() => sessionStorage.clear());

  it('has nothing to restore when nothing was saved', () => {
    expect(loadCheckout(sessionStorage)).toBeUndefined();
    expect(loadCheckout(undefined)).toBeUndefined();
  });

  it.each([
    ['broken JSON', '{step:'],
    ['an unknown step', { step: 'paid' }],
    ['a value that is not an object', '"form"'],
  ])('ignores %s', (_, raw) => {
    expect(loadCheckout(storageWith(raw))).toBeUndefined();
  });

  it.each(['catalog', 'cart', 'form'] as const)(
    'goes back to the %s step with the delivery filled in',
    (step) => {
      saveCheckout(sessionStorage, {
        step,
        delivery: DELIVERY,
        transactionId: null,
        transaction: null,
      });

      expect(loadCheckout(sessionStorage)).toEqual({
        checkout: { ...initialCheckoutState, step, delivery: DELIVERY },
        payment: initialPaymentState,
      });
    },
  );

  it('asks for the card again when the page was refreshed on the summary', () => {
    saveCheckout(sessionStorage, {
      step: 'summary',
      delivery: DELIVERY,
      transactionId: null,
      transaction: null,
    });

    expect(loadCheckout(sessionStorage)?.checkout).toMatchObject({
      step: 'form',
      delivery: DELIVERY,
      card: null,
    });
  });

  it('goes back to the form when the payment was not created yet', () => {
    saveCheckout(sessionStorage, {
      step: 'result',
      delivery: DELIVERY,
      transactionId: null,
      transaction: null,
    });

    expect(loadCheckout(sessionStorage)?.checkout.step).toBe('form');
  });

  it('goes back to the catalog when there is no delivery to fill in', () => {
    saveCheckout(sessionStorage, {
      step: 'summary',
      delivery: null,
      transactionId: null,
      transaction: null,
    });

    expect(loadCheckout(sessionStorage)?.checkout.step).toBe('catalog');
  });

  it('shows a pending payment as still processing', () => {
    const transaction = transactionWith('PENDING');
    saveCheckout(sessionStorage, {
      step: 'result',
      delivery: DELIVERY,
      transactionId: null,
      transaction,
    });

    const restored = loadCheckout(sessionStorage);

    expect(restored?.checkout.step).toBe('result');
    expect(restored?.payment).toEqual({
      ...initialPaymentState,
      transactionId: transaction.id,
      transaction,
      status: 'processing',
    });
  });

  it('keeps waiting for a payment whose answer was lost in the refresh', () => {
    saveCheckout(sessionStorage, {
      step: 'result',
      delivery: DELIVERY,
      transactionId: 'tx-9',
      transaction: null,
    });

    const restored = loadCheckout(sessionStorage);

    expect(restored?.checkout.step).toBe('result');
    expect(restored?.payment).toEqual({
      ...initialPaymentState,
      transactionId: 'tx-9',
      status: 'processing',
    });
  });

  it('ignores a saved id that is not text', () => {
    const restored = loadCheckout(
      storageWith({ step: 'result', delivery: DELIVERY, transactionId: 7 }),
    );

    expect(restored?.checkout.step).toBe('form');
  });

  it('shows a final payment as finished', () => {
    saveCheckout(sessionStorage, {
      step: 'result',
      delivery: DELIVERY,
      transactionId: null,
      transaction: transactionWith('APPROVED'),
    });

    expect(loadCheckout(sessionStorage)?.payment.status).toBe('finished');
  });

  it('forgets an old transaction when the buyer had moved on from the result', () => {
    saveCheckout(sessionStorage, {
      step: 'form',
      delivery: DELIVERY,
      transactionId: null,
      transaction: transactionWith('DECLINED'),
    });

    expect(loadCheckout(sessionStorage)?.payment).toEqual(initialPaymentState);
  });

  it.each([
    ['a missing delivery field', { ...DELIVERY, city: '' }],
    ['a delivery that is not an object', 'Cali'],
  ])('drops %s', (_, delivery) => {
    const restored = loadCheckout(storageWith({ step: 'form', delivery }));

    expect(restored?.checkout.delivery).toBeNull();
  });

  it('keeps only the known delivery fields', () => {
    const restored = loadCheckout(
      storageWith({ step: 'form', delivery: { ...DELIVERY, cvc: '123' } }),
    );

    expect(restored?.checkout.delivery).toEqual(DELIVERY);
  });

  it.each([
    ['an unknown status', { ...transactionWith('APPROVED'), status: 'PAID' }],
    ['a broken amount', { ...transactionWith('APPROVED'), total: '1' }],
    ['a negative amount', { ...transactionWith('APPROVED'), baseFee: -1 }],
    ['no id', { ...transactionWith('APPROVED'), id: '' }],
    ['a value that is not an object', 'tx-1'],
  ])('drops a transaction with %s', (_, transaction) => {
    const restored = loadCheckout(
      storageWith({ step: 'result', delivery: DELIVERY, transaction }),
    );

    expect(restored?.checkout.step).toBe('form');
    expect(restored?.payment.transaction).toBeNull();
  });

  it('keeps only the known transaction fields', () => {
    const transaction = transactionWith('APPROVED');
    const restored = loadCheckout(
      storageWith({
        step: 'result',
        delivery: DELIVERY,
        transaction: { ...transaction, cardToken: 'tok_1' },
      }),
    );

    expect(restored?.payment.transaction).toEqual(transaction);
  });

  it('keeps working when the storage cannot be written', () => {
    const storage = storageWith(null);
    jest.mocked(storage.setItem).mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });

    expect(() =>
      saveCheckout(storage, {
        step: 'cart',
        delivery: null,
        transactionId: null,
        transaction: null,
      }),
    ).not.toThrow();
  });

  it('saves the progress when it changes and never the card', () => {
    const store = createAppStore(fakeExtra());
    const storage = storageWith(null);
    const unsubscribe = persistCheckout(store, storage);

    store.dispatch(cartOpened());
    store.dispatch({ type: 'unrelated/action' });
    store.dispatch(checkoutStarted());
    store.dispatch(checkoutFormSubmitted({ delivery: DELIVERY, card: CARD }));
    store.dispatch(paymentStarted('tx-1'));
    store.dispatch(paymentUpdated(transactionWith('PENDING')));
    unsubscribe();
    store.dispatch(cartOpened());

    const calls = jest.mocked(storage.setItem).mock.calls;
    expect(calls).toHaveLength(5);
    expect(calls.every(([key]) => key === CHECKOUT_STORAGE_KEY)).toBe(true);
    const saved = calls.map(([, value]) => value).join('\n');
    expect(saved).not.toContain(CARD.lastFour);
    expect(saved).not.toContain(CARD.holder);
    expect(JSON.parse(calls[3][1])).toMatchObject({ transactionId: 'tx-1' });
    expect(JSON.parse(calls[4][1])).toEqual({
      step: 'summary',
      delivery: DELIVERY,
      transactionId: 'tx-1',
      transaction: transactionWith('PENDING'),
    });
  });
});

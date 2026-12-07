import { createAppStore, type RootState } from '../../app/store';
import type { ThunkExtra } from '../../app/thunk-extra';
import { HttpError } from '../../shared/api/http-client';
import { CARD, DELIVERY } from '../../test/checkout';
import {
  ACCEPTANCE,
  fakePaymentApi,
  PAYMENT_CONFIG,
  transactionWith,
} from '../../test/payment';
import { fakeExtra, PRODUCTS } from '../../test/render';
import { initialCheckoutState } from '../checkout/checkout.slice';
import {
  CARD_REJECTED_MESSAGE,
  PROVIDER_UNREACHABLE_MESSAGE,
} from './payment.api';
import { initialPaymentState } from './payment.slice';
import {
  MAX_POLLS,
  OUT_OF_STOCK_MESSAGE,
  PAYMENT_FAILED_MESSAGE,
  PAYMENT_NOT_STARTED_MESSAGE,
  PAYMENT_UNKNOWN_MESSAGE,
  payOrder,
  POLL_INTERVAL_MS,
  refreshPayment,
  RESUME_ATTEMPTS,
  resumePayment,
  submitCard,
} from './payment.thunks';

const [headphones] = PRODUCTS;
const cardData = {
  number: '4242424242424242',
  cvc: '123',
  expMonth: '12',
  expYear: '29',
  holder: 'ANA GOMEZ',
};

const readyToPay: Partial<RootState> = {
  products: { items: PRODUCTS, status: 'succeeded', error: null },
  cart: { items: [{ productId: headphones.id, quantity: 2 }] },
  checkout: {
    ...initialCheckoutState,
    step: 'summary',
    delivery: DELIVERY,
    card: { ...CARD, installments: 3 },
  },
  payment: {
    ...initialPaymentState,
    cardToken: 'tok_test_1',
    acceptance: ACCEPTANCE,
  },
};

const storeWith = (
  extra: ThunkExtra = fakeExtra(),
  state: Partial<RootState> = readyToPay,
) => createAppStore(extra, state);

describe('submitCard', () => {
  it('tokenizes the card with fresh tokens and moves to the summary', async () => {
    const extra = fakeExtra();
    const store = storeWith(extra, {
      checkout: { ...initialCheckoutState, step: 'form' },
    });
    const actions: string[] = [];
    store.subscribe(() => actions.push(JSON.stringify(store.getState())));

    await store.dispatch(
      submitCard({ delivery: DELIVERY, card: CARD }, cardData),
    );

    expect(extra.paymentApi.tokenizeCard).toHaveBeenCalledWith(
      PAYMENT_CONFIG,
      cardData,
    );
    expect(store.getState().payment).toMatchObject({
      tokenizing: false,
      cardToken: 'tok_test_1',
      acceptance: ACCEPTANCE,
    });
    expect(store.getState().checkout).toMatchObject({
      step: 'summary',
      card: CARD,
    });
    expect(actions.join()).not.toContain('4242424242424242');
    expect(actions.join()).not.toContain('"cvc"');
  });

  it('keeps the form open with the error when the card is rejected', async () => {
    const store = storeWith(
      fakeExtra({
        paymentApi: fakePaymentApi({
          tokenizeCard: jest
            .fn()
            .mockRejectedValue(new Error(CARD_REJECTED_MESSAGE)),
        }),
      }),
      { checkout: { ...initialCheckoutState, step: 'form' } },
    );

    await store.dispatch(
      submitCard({ delivery: DELIVERY, card: CARD }, cardData),
    );

    expect(store.getState().payment).toMatchObject({
      tokenizing: false,
      tokenError: CARD_REJECTED_MESSAGE,
      cardToken: null,
    });
    expect(store.getState().checkout.step).toBe('form');
  });

  it('uses a generic message when our API fails', async () => {
    const store = storeWith(
      fakeExtra({
        paymentApi: fakePaymentApi({
          getConfig: jest
            .fn()
            .mockRejectedValue(new HttpError(503, 'provider down')),
        }),
      }),
    );

    await store.dispatch(
      submitCard({ delivery: DELIVERY, card: CARD }, cardData),
    );

    expect(store.getState().payment.tokenError).toBe(
      PROVIDER_UNREACHABLE_MESSAGE,
    );
  });
});

describe('payOrder', () => {
  it('creates the customer, the delivery and the transaction with the cart items', async () => {
    const extra = fakeExtra();
    const store = storeWith(extra);

    await store.dispatch(payOrder());

    const api = extra.paymentApi;
    expect(api.createCustomer).toHaveBeenCalledWith({
      fullName: DELIVERY.fullName,
      email: DELIVERY.email,
      phone: DELIVERY.phone,
    });
    expect(api.createDelivery).toHaveBeenCalledWith({
      customerId: 'customer-1',
      address: DELIVERY.address,
      city: DELIVERY.city,
      department: DELIVERY.department,
    });
    expect(api.createTransaction).toHaveBeenCalledWith({
      id: 'tx-new',
      items: [{ productId: headphones.id, quantity: 2 }],
      customerId: 'customer-1',
      deliveryId: 'delivery-1',
      cardToken: 'tok_test_1',
      installments: 3,
      acceptanceToken: ACCEPTANCE.acceptanceToken,
      acceptPersonalAuth: ACCEPTANCE.personalDataAuthToken,
    });
  });

  it('polls until the payment is approved, empties the cart and reloads the stock', async () => {
    const extra = fakeExtra();
    const store = storeWith(extra);

    await store.dispatch(payOrder());

    expect(extra.wait).toHaveBeenCalledWith(POLL_INTERVAL_MS);
    expect(extra.paymentApi.getTransaction).toHaveBeenCalledWith('tx-1');
    expect(store.getState().payment).toMatchObject({
      status: 'finished',
      transaction: transactionWith('APPROVED'),
      cardToken: null,
      acceptance: null,
    });
    expect(store.getState().checkout.step).toBe('result');
    expect(store.getState().cart.items).toEqual([]);
    expect(extra.productsApi.getProducts).toHaveBeenCalled();
  });

  it('keeps the cart when the payment is declined', async () => {
    const store = storeWith(
      fakeExtra({
        paymentApi: fakePaymentApi({
          createTransaction: jest
            .fn()
            .mockResolvedValue(transactionWith('DECLINED')),
        }),
      }),
    );

    await store.dispatch(payOrder());

    expect(store.getState().payment.transaction?.status).toBe('DECLINED');
    expect(store.getState().cart.items).toHaveLength(1);
  });

  it('stops polling after the last attempt and keeps it as pending', async () => {
    const getTransaction = jest
      .fn()
      .mockRejectedValueOnce(new Error('timeout'))
      .mockResolvedValue(transactionWith('PENDING'));
    const extra = fakeExtra({
      paymentApi: fakePaymentApi({ getTransaction }),
    });
    const store = storeWith(extra);

    await store.dispatch(payOrder());

    expect(getTransaction).toHaveBeenCalledTimes(MAX_POLLS);
    expect(store.getState().payment).toMatchObject({
      status: 'finished',
      transaction: { status: 'PENDING' },
    });
  });

  it.each([
    [new HttpError(409, 'Only 1 units left'), OUT_OF_STOCK_MESSAGE],
    [new HttpError(500, 'boom'), PAYMENT_FAILED_MESSAGE],
    [new Error('offline'), PAYMENT_FAILED_MESSAGE],
  ])(
    'shows a message when creating the payment fails (%p)',
    async (error, message) => {
      const store = storeWith(
        fakeExtra({
          paymentApi: fakePaymentApi({
            createTransaction: jest.fn().mockRejectedValue(error),
          }),
        }),
      );

      await store.dispatch(payOrder());

      expect(store.getState().payment).toMatchObject({
        status: 'failed',
        error: message,
        cardToken: null,
      });
      expect(store.getState().cart.items).toHaveLength(1);
    },
  );

  it.each([
    ['there is no card token', { payment: initialPaymentState }],
    ['the cart is empty', { cart: { items: [] } }],
    [
      'a payment is already in progress',
      {
        payment: {
          ...initialPaymentState,
          status: 'processing' as const,
          cardToken: 'tok',
          acceptance: ACCEPTANCE,
        },
      },
    ],
    [
      'the delivery is missing',
      { checkout: { ...initialCheckoutState, card: CARD } },
    ],
    [
      'the card is missing',
      { checkout: { ...initialCheckoutState, delivery: DELIVERY } },
    ],
    [
      'the acceptance is missing',
      {
        payment: { ...initialPaymentState, cardToken: 'tok' },
      },
    ],
  ])('does nothing when %s', async (_case, overrides) => {
    const extra = fakeExtra();
    const store = storeWith(extra, { ...readyToPay, ...overrides });

    await store.dispatch(payOrder());

    expect(extra.paymentApi.createCustomer).not.toHaveBeenCalled();
  });
});

describe('refreshPayment', () => {
  it('checks a pending payment again until it is final', async () => {
    const extra = fakeExtra();
    const store = storeWith(extra, {
      ...readyToPay,
      checkout: { ...initialCheckoutState, step: 'result' },
      payment: {
        ...initialPaymentState,
        status: 'finished',
        transaction: transactionWith('PENDING'),
      },
    });

    await store.dispatch(refreshPayment());

    expect(store.getState().payment).toMatchObject({
      status: 'finished',
      transaction: { status: 'APPROVED' },
    });
  });

  it('does nothing when the payment is already final', async () => {
    const extra = fakeExtra();
    const store = storeWith(extra, {
      payment: {
        ...initialPaymentState,
        status: 'finished',
        transaction: transactionWith('APPROVED'),
      },
    });

    await store.dispatch(refreshPayment());

    expect(extra.paymentApi.getTransaction).not.toHaveBeenCalled();
  });
});

describe('resumePayment', () => {
  const resumingWith = (
    getTransaction: jest.Mock,
    payment: Partial<RootState['payment']> = {},
  ) => {
    const extra = fakeExtra({
      paymentApi: fakePaymentApi({ getTransaction }),
    });
    const store = storeWith(extra, {
      ...readyToPay,
      checkout: { ...initialCheckoutState, step: 'result' },
      payment: {
        ...initialPaymentState,
        status: 'processing',
        transactionId: 'tx-1',
        ...payment,
      },
    });
    return { extra, store };
  };

  it('finds a payment whose answer was lost and follows it to the end', async () => {
    const getTransaction = jest
      .fn()
      .mockRejectedValueOnce(new HttpError(404, 'not found'))
      .mockResolvedValueOnce(transactionWith('PENDING'))
      .mockResolvedValueOnce(transactionWith('APPROVED'));
    const { extra, store } = resumingWith(getTransaction);

    await store.dispatch(resumePayment());

    expect(getTransaction).toHaveBeenCalledWith('tx-1');
    expect(extra.wait).toHaveBeenCalledWith(POLL_INTERVAL_MS);
    expect(store.getState().payment).toMatchObject({
      status: 'finished',
      transaction: { status: 'APPROVED' },
    });
  });

  it('tells the buyer nothing was charged when the payment never started', async () => {
    const getTransaction = jest
      .fn()
      .mockRejectedValue(new HttpError(404, 'not found'));
    const { extra, store } = resumingWith(getTransaction);

    await store.dispatch(resumePayment());

    expect(getTransaction).toHaveBeenCalledTimes(RESUME_ATTEMPTS);
    expect(extra.wait).toHaveBeenCalledTimes(RESUME_ATTEMPTS - 1);
    expect(store.getState().payment).toMatchObject({
      status: 'failed',
      error: PAYMENT_NOT_STARTED_MESSAGE,
      transactionId: null,
    });
  });

  it('does not claim nothing was charged when the API cannot be reached', async () => {
    const { store } = resumingWith(
      jest.fn().mockRejectedValue(new HttpError(0, 'offline')),
    );

    await store.dispatch(resumePayment());

    expect(store.getState().payment.error).toBe(PAYMENT_UNKNOWN_MESSAGE);
  });

  it('checks again a saved payment that was still pending', async () => {
    const { store } = resumingWith(
      jest.fn().mockResolvedValue(transactionWith('APPROVED')),
      { transaction: transactionWith('PENDING') },
    );

    await store.dispatch(resumePayment());

    expect(store.getState().payment.transaction?.status).toBe('APPROVED');
  });

  it.each([
    [
      'no payment was started',
      { status: 'idle' as const, transactionId: null },
    ],
    ['the payment had failed', { status: 'failed' as const }],
  ])('does nothing when %s', async (_, payment) => {
    const getTransaction = jest.fn();
    const { store } = resumingWith(getTransaction, payment);

    await store.dispatch(resumePayment());

    expect(getTransaction).not.toHaveBeenCalled();
  });
});

import { checkoutClosed } from '../checkout/checkout.slice';
import { ACCEPTANCE, transactionWith } from '../../test/payment';
import {
  cardTokenFailed,
  cardTokenized,
  cardTokenRequested,
  initialPaymentState,
  paymentReducer,
  paymentStarted,
  paymentUpdated,
} from './payment.slice';

describe('payment slice', () => {
  it('tracks the card tokenization', () => {
    let state = paymentReducer(initialPaymentState, cardTokenRequested());
    expect(state).toMatchObject({ tokenizing: true, tokenError: null });

    state = paymentReducer(state, cardTokenFailed('mala tarjeta'));
    expect(state).toMatchObject({
      tokenizing: false,
      tokenError: 'mala tarjeta',
    });

    state = paymentReducer(
      paymentReducer(state, cardTokenRequested()),
      cardTokenized({ cardToken: 'tok', acceptance: ACCEPTANCE }),
    );
    expect(state).toMatchObject({
      tokenizing: false,
      tokenError: null,
      cardToken: 'tok',
      acceptance: ACCEPTANCE,
    });
  });

  it('keeps processing while the transaction is pending and drops the tokens', () => {
    const started = paymentReducer(
      { ...initialPaymentState, cardToken: 'tok', acceptance: ACCEPTANCE },
      paymentStarted('tx-1'),
    );

    const state = paymentReducer(
      started,
      paymentUpdated(transactionWith('PENDING')),
    );

    expect(started.transactionId).toBe('tx-1');
    expect(state).toMatchObject({
      status: 'processing',
      transactionId: 'tx-1',
      cardToken: null,
      acceptance: null,
    });
  });

  it('forgets everything when the checkout is closed', () => {
    const state = paymentReducer(
      { ...initialPaymentState, status: 'finished', cardToken: 'tok' },
      checkoutClosed(),
    );

    expect(state).toEqual(initialPaymentState);
  });
});

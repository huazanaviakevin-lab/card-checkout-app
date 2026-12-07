import type { AppDispatch, RootState } from '../../app/store';
import type { ThunkExtra } from '../../app/thunk-extra';
import { HttpError } from '../../shared/api/http-client';
import { selectCartLines } from '../cart/cart.selectors';
import type { CardData } from '../checkout/card';
import {
  checkoutFormSubmitted,
  checkoutResultShown,
  type CardSummary,
  type DeliveryInfo,
} from '../checkout/checkout.slice';
import { fetchProducts } from '../products/products.slice';
import {
  PROVIDER_UNREACHABLE_MESSAGE,
  type PaymentTransaction,
} from './payment.api';
import {
  cardTokenFailed,
  cardTokenized,
  cardTokenRequested,
  paymentFailed,
  paymentPollingStopped,
  paymentStarted,
  paymentUpdated,
} from './payment.slice';

export const POLL_INTERVAL_MS = 2000;
export const MAX_POLLS = 15;

export const OUT_OF_STOCK_MESSAGE =
  'Uno de los productos ya no tiene unidades suficientes. Revisa tu carrito.';
export const PAYMENT_FAILED_MESSAGE =
  'No pudimos procesar el pago. Inténtalo de nuevo.';
export const RESUME_ATTEMPTS = 5;
export const PAYMENT_NOT_STARTED_MESSAGE =
  'El pago no alcanzó a iniciarse antes de recargar la página y no se hizo ningún cobro. Ingresa la tarjeta de nuevo.';
export const PAYMENT_UNKNOWN_MESSAGE =
  'No pudimos consultar el estado de tu pago. Espera unos minutos antes de intentarlo de nuevo.';

type AppThunk = (
  dispatch: AppDispatch,
  getState: () => RootState,
  extra: ThunkExtra,
) => Promise<void>;

const messageOf = (error: unknown, fallback: string): string =>
  error instanceof Error && !(error instanceof HttpError)
    ? error.message
    : fallback;

/**
 * Gets fresh acceptance tokens and tokenizes the card at the provider.
 * A plain thunk on purpose: the card data is an argument of this function,
 * never the payload of an action, so it does not end up in the store or
 * in the Redux DevTools.
 */
export const submitCard =
  (
    details: { delivery: DeliveryInfo; card: CardSummary },
    cardData: CardData,
  ): AppThunk =>
  async (dispatch, _getState, { paymentApi }) => {
    dispatch(cardTokenRequested());
    try {
      const config = await paymentApi.getConfig();
      const cardToken = await paymentApi.tokenizeCard(config, cardData);
      dispatch(
        cardTokenized({
          cardToken,
          acceptance: {
            acceptanceToken: config.acceptanceToken,
            termsUrl: config.termsUrl,
            personalDataAuthToken: config.personalDataAuthToken,
            personalDataPolicyUrl: config.personalDataPolicyUrl,
          },
        }),
      );
      dispatch(checkoutFormSubmitted(details));
    } catch (error) {
      dispatch(cardTokenFailed(messageOf(error, PROVIDER_UNREACHABLE_MESSAGE)));
    }
  };

/** Asks the API for the status until it is final or the attempts run out. */
const pollUntilFinal = async (
  dispatch: AppDispatch,
  { paymentApi, wait }: ThunkExtra,
  initial: PaymentTransaction,
): Promise<void> => {
  let transaction = initial;
  for (
    let poll = 0;
    transaction.status === 'PENDING' && poll < MAX_POLLS;
    poll++
  ) {
    await wait(POLL_INTERVAL_MS);
    try {
      transaction = await paymentApi.getTransaction(transaction.id);
      dispatch(paymentUpdated(transaction));
    } catch {
      /* A failed check is retried on the next poll. */
    }
  }
  if (transaction.status === 'PENDING') {
    dispatch(paymentPollingStopped());
  }
  void dispatch(fetchProducts());
};

/** Creates the customer, the delivery and the transaction, then waits for it. */
export const payOrder = (): AppThunk => async (dispatch, getState, extra) => {
  const state = getState();
  const { delivery, card } = state.checkout;
  const { cardToken, acceptance, status } = state.payment;
  const lines = selectCartLines(state);
  if (
    !delivery ||
    !card ||
    !cardToken ||
    !acceptance ||
    lines.length === 0 ||
    status === 'processing'
  ) {
    return;
  }

  const id = extra.newId();
  dispatch(paymentStarted(id));
  dispatch(checkoutResultShown());

  let transaction: PaymentTransaction;
  try {
    const customer = await extra.paymentApi.createCustomer({
      fullName: delivery.fullName,
      email: delivery.email,
      phone: delivery.phone,
    });
    const deliveryRow = await extra.paymentApi.createDelivery({
      customerId: customer.id,
      address: delivery.address,
      city: delivery.city,
      department: delivery.department,
    });
    transaction = await extra.paymentApi.createTransaction({
      id,
      items: lines.map(({ product, quantity }) => ({
        productId: product.id,
        quantity,
      })),
      customerId: customer.id,
      deliveryId: deliveryRow.id,
      cardToken,
      installments: card.installments,
      acceptanceToken: acceptance.acceptanceToken,
      acceptPersonalAuth: acceptance.personalDataAuthToken,
    });
  } catch (error) {
    const outOfStock = error instanceof HttpError && error.status === 409;
    dispatch(
      paymentFailed(outOfStock ? OUT_OF_STOCK_MESSAGE : PAYMENT_FAILED_MESSAGE),
    );
    return;
  }

  dispatch(paymentUpdated(transaction));
  await pollUntilFinal(dispatch, extra, transaction);
};

/** Checks again a payment that was still PENDING when the polling stopped. */
export const refreshPayment =
  (): AppThunk => async (dispatch, getState, extra) => {
    const transaction = getState().payment.transaction;
    if (!transaction || transaction.status !== 'PENDING') return;
    dispatch(paymentUpdated(transaction));
    await pollUntilFinal(dispatch, extra, transaction);
  };

export const resumePayment =
  (): AppThunk => async (dispatch, getState, extra) => {
    const { transaction, transactionId, status } = getState().payment;
    if (transaction) {
      await refreshPayment()(dispatch, getState, extra);
      return;
    }
    if (status !== 'processing' || !transactionId) return;

    let neverStarted = false;
    for (let attempt = 0; attempt < RESUME_ATTEMPTS; attempt++) {
      try {
        const found = await extra.paymentApi.getTransaction(transactionId);
        dispatch(paymentUpdated(found));
        await pollUntilFinal(dispatch, extra, found);
        return;
      } catch (error) {
        neverStarted = error instanceof HttpError && error.status === 404;
      }
      if (attempt < RESUME_ATTEMPTS - 1) await extra.wait(POLL_INTERVAL_MS);
    }
    dispatch(
      paymentFailed(
        neverStarted ? PAYMENT_NOT_STARTED_MESSAGE : PAYMENT_UNKNOWN_MESSAGE,
      ),
    );
  };

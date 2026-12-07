import type { AppStore, RootState } from '../../app/store';
import type {
  PaymentTransaction,
  TransactionStatus,
} from '../payment/payment.api';
import {
  initialPaymentState,
  type PaymentState,
} from '../payment/payment.slice';
import {
  initialCheckoutState,
  type CheckoutState,
  type CheckoutStep,
  type DeliveryInfo,
} from './checkout.slice';

export const CHECKOUT_STORAGE_KEY = 'checkout.session.v1';

/**
 * What survives a refresh. The card is left out on purpose: no number, CVC,
 * token or even last four digits. A buyer who refreshes on the summary is
 * asked for the card again.
 */
interface StoredCheckout {
  step: CheckoutStep;
  delivery: DeliveryInfo | null;
  /** Saved before the API answers, so a refresh mid-payment can find it. */
  transactionId: string | null;
  transaction: PaymentTransaction | null;
}

const STEPS: CheckoutStep[] = ['catalog', 'cart', 'form', 'summary', 'result'];
const STATUSES: TransactionStatus[] = [
  'PENDING',
  'APPROVED',
  'DECLINED',
  'VOIDED',
  'ERROR',
];
const DELIVERY_FIELDS: (keyof DeliveryInfo)[] = [
  'fullName',
  'email',
  'phone',
  'address',
  'city',
  'department',
];
const AMOUNT_FIELDS = ['subtotal', 'baseFee', 'deliveryFee', 'total'] as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= 200;

const toDelivery = (value: unknown): DeliveryInfo | null => {
  if (!isRecord(value)) return null;
  if (!DELIVERY_FIELDS.every((field) => isText(value[field]))) return null;
  return Object.fromEntries(
    DELIVERY_FIELDS.map((field) => [field, value[field]]),
  ) as unknown as DeliveryInfo;
};

const toTransaction = (value: unknown): PaymentTransaction | null => {
  if (!isRecord(value)) return null;
  const { id, reference, status } = value;
  const amountsOk = AMOUNT_FIELDS.every(
    (field) => Number.isInteger(value[field]) && (value[field] as number) >= 0,
  );
  if (
    !isText(id) ||
    !isText(reference) ||
    !STATUSES.includes(status as TransactionStatus) ||
    !amountsOk
  ) {
    return null;
  }
  return {
    id,
    reference,
    status: status as TransactionStatus,
    subtotal: value.subtotal as number,
    baseFee: value.baseFee as number,
    deliveryFee: value.deliveryFee as number,
    total: value.total as number,
  };
};

const read = (storage: Storage | undefined): StoredCheckout | undefined => {
  try {
    const parsed: unknown = JSON.parse(
      storage?.getItem(CHECKOUT_STORAGE_KEY) ?? 'null',
    );
    if (!isRecord(parsed) || !STEPS.includes(parsed.step as CheckoutStep)) {
      return undefined;
    }
    return {
      step: parsed.step as CheckoutStep,
      delivery: toDelivery(parsed.delivery),
      transactionId: isText(parsed.transactionId) ? parsed.transactionId : null,
      transaction: toTransaction(parsed.transaction),
    };
  } catch {
    return undefined;
  }
};

/** Where to land after a refresh, given what was saved. */
const resumeStep = ({
  step,
  delivery,
  transactionId,
  transaction,
}: StoredCheckout) => {
  if (step === 'result' && (transaction || transactionId)) return 'result';
  // Without the card (never saved) the summary and a payment that was not
  // created yet both go back to the form, with the delivery filled in.
  if (step === 'summary' || step === 'result')
    return delivery ? 'form' : 'catalog';
  return step;
};

/** Rebuilds the checkout and payment state saved before the refresh. */
export const loadCheckout = (
  storage: Storage | undefined,
): Pick<RootState, 'checkout' | 'payment'> | undefined => {
  const stored = read(storage);
  if (!stored) return undefined;
  const step = resumeStep(stored);
  const inResult = step === 'result';
  const transaction = inResult ? stored.transaction : null;
  const transactionId = inResult
    ? (transaction?.id ?? stored.transactionId)
    : null;

  const checkout: CheckoutState = {
    ...initialCheckoutState,
    step,
    delivery: stored.delivery,
  };
  const payment: PaymentState = transactionId
    ? {
        ...initialPaymentState,
        transactionId,
        transaction,
        status:
          transaction && transaction.status !== 'PENDING'
            ? 'finished'
            : 'processing',
      }
    : initialPaymentState;
  return { checkout, payment };
};

export const saveCheckout = (
  storage: Storage | undefined,
  state: StoredCheckout,
) => {
  try {
    storage?.setItem(CHECKOUT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked: the progress just won't survive a refresh.
  }
};

const pick = (state: RootState): StoredCheckout => ({
  step: state.checkout.step,
  delivery: state.checkout.delivery,
  transactionId: state.payment.transactionId,
  transaction: state.payment.transaction,
});

/** Saves the progress whenever the step, delivery or payment change. */
export const persistCheckout = (
  store: AppStore,
  storage: Storage | undefined,
) => {
  let last = pick(store.getState());
  return store.subscribe(() => {
    const next = pick(store.getState());
    if (
      next.step === last.step &&
      next.delivery === last.delivery &&
      next.transactionId === last.transactionId &&
      next.transaction === last.transaction
    ) {
      return;
    }
    last = next;
    saveCheckout(storage, next);
  });
};

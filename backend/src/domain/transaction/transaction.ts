import { err, ok, Result } from '../../shared/result';
import { invalidTransaction, TransactionError } from './transaction.errors';

export const TRANSACTION_STATUSES = [
  'PENDING',
  'APPROVED',
  'DECLINED',
  'VOIDED',
  'ERROR',
] as const;

export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];

export type FinalTransactionStatus = Exclude<TransactionStatus, 'PENDING'>;

export const MAX_QUANTITY_PER_ITEM = 10;
export const MAX_ITEMS_PER_TRANSACTION = 20;

export interface TransactionFees {
  baseFee: number;
  deliveryFee: number;
}

export interface TransactionItem {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export interface TransactionProps {
  id: string;
  customerId: string;
  deliveryId: string;
  items: TransactionItem[];
  subtotal: number;
  baseFee: number;
  deliveryFee: number;
  total: number;
  status: TransactionStatus;
  providerTransactionId: string | null;
}

export interface OpenTransactionInput {
  id: string;
  customerId: string;
  deliveryId: string;
  items: TransactionItem[];
  fees: TransactionFees;
}

const isNonNegativeInteger = (value: number): boolean =>
  Number.isInteger(value) && value >= 0;

const isPositiveInteger = (value: number): boolean =>
  Number.isInteger(value) && value > 0;

const isStatus = (value: string): value is TransactionStatus =>
  (TRANSACTION_STATUSES as readonly string[]).includes(value);

const sumItems = (items: TransactionItem[]): number =>
  items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

const checkNewItems = (items: TransactionItem[]): string | null => {
  if (items.length < 1 || items.length > MAX_ITEMS_PER_TRANSACTION) {
    return `items must have between 1 and ${MAX_ITEMS_PER_TRANSACTION} products`;
  }
  const ids = new Set(items.map((item) => item.productId));
  if (ids.size !== items.length) {
    return 'items must not repeat a product';
  }
  const validQuantity = (quantity: number) =>
    isPositiveInteger(quantity) && quantity <= MAX_QUANTITY_PER_ITEM;
  if (!items.every((item) => validQuantity(item.quantity))) {
    return `quantity must be an integer between 1 and ${MAX_QUANTITY_PER_ITEM}`;
  }
  return null;
};

const checkStoredItems = (items: TransactionItem[]): string | null => {
  if (items.length === 0) {
    return 'a transaction needs at least one item';
  }
  if (!items.every((item) => isPositiveInteger(item.quantity))) {
    return 'quantity must be a positive integer';
  }
  if (!items.every((item) => isPositiveInteger(item.unitPrice))) {
    return 'amounts must be integers in COP';
  }
  return null;
};

/** A purchase of one or more products, paid by card, in COP (whole pesos). */
export class Transaction {
  private constructor(private readonly props: TransactionProps) {}

  /** Starts a new purchase in PENDING and computes its total. */
  static open(
    input: OpenTransactionInput,
  ): Result<Transaction, TransactionError> {
    const { items, fees } = input;

    const problem = checkNewItems(items);
    if (problem) {
      return err(invalidTransaction(problem));
    }

    const subtotal = sumItems(items);
    return Transaction.restore({
      id: input.id,
      customerId: input.customerId,
      deliveryId: input.deliveryId,
      items: items.map((item) => ({ ...item })),
      subtotal,
      baseFee: fees.baseFee,
      deliveryFee: fees.deliveryFee,
      total: subtotal + fees.baseFee + fees.deliveryFee,
      status: 'PENDING',
      providerTransactionId: null,
    });
  }

  /** Rebuilds a transaction from stored data, checking it is consistent. */
  static restore(
    props: TransactionProps,
  ): Result<Transaction, TransactionError> {
    const problem = checkStoredItems(props.items);
    if (problem) {
      return err(invalidTransaction(problem));
    }
    if (![props.baseFee, props.deliveryFee].every(isNonNegativeInteger)) {
      return err(invalidTransaction('amounts must be integers in COP'));
    }
    if (props.subtotal !== sumItems(props.items)) {
      return err(invalidTransaction('subtotal does not match its items'));
    }
    if (props.total !== props.subtotal + props.baseFee + props.deliveryFee) {
      return err(invalidTransaction('total does not match its amounts'));
    }
    if (!isStatus(props.status)) {
      return err(invalidTransaction(`unknown status ${String(props.status)}`));
    }
    return ok(
      new Transaction({
        ...props,
        items: props.items.map((item) => ({ ...item })),
      }),
    );
  }

  get id(): string {
    return this.props.id;
  }

  /** Our unique reference sent to the payment provider. */
  get reference(): string {
    return this.props.id;
  }

  get customerId(): string {
    return this.props.customerId;
  }

  get deliveryId(): string {
    return this.props.deliveryId;
  }

  get items(): TransactionItem[] {
    return this.props.items.map((item) => ({ ...item }));
  }

  get subtotal(): number {
    return this.props.subtotal;
  }

  get baseFee(): number {
    return this.props.baseFee;
  }

  get deliveryFee(): number {
    return this.props.deliveryFee;
  }

  get total(): number {
    return this.props.total;
  }

  /** The provider works with cents; our prices are whole pesos. */
  get amountInCents(): number {
    return this.props.total * 100;
  }

  get status(): TransactionStatus {
    return this.props.status;
  }

  get providerTransactionId(): string | null {
    return this.props.providerTransactionId;
  }

  isPending(): boolean {
    return this.props.status === 'PENDING';
  }

  isApproved(): boolean {
    return this.props.status === 'APPROVED';
  }

  /** Links the transaction to the payment created at the provider. */
  linkToProvider(
    providerTransactionId: string,
  ): Result<Transaction, TransactionError> {
    if (!this.isPending()) {
      return err(
        invalidTransaction('only a pending transaction can be linked'),
      );
    }
    return ok(new Transaction({ ...this.props, providerTransactionId }));
  }

  /** Moves a pending transaction to its final status. */
  complete(
    status: FinalTransactionStatus,
  ): Result<Transaction, TransactionError> {
    if (!this.isPending()) {
      return err(
        invalidTransaction(`transaction is already ${this.props.status}`),
      );
    }
    return ok(new Transaction({ ...this.props, status }));
  }

  toPrimitives(): TransactionProps {
    return { ...this.props, items: this.items };
  }
}

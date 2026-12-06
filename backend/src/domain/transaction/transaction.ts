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

export const MAX_QUANTITY_PER_TRANSACTION = 10;

export interface TransactionFees {
  baseFee: number;
  deliveryFee: number;
}

export interface TransactionProps {
  id: string;
  productId: string;
  customerId: string;
  deliveryId: string;
  quantity: number;
  unitPrice: number;
  baseFee: number;
  deliveryFee: number;
  total: number;
  status: TransactionStatus;
  providerTransactionId: string | null;
}

export interface OpenTransactionInput {
  id: string;
  productId: string;
  customerId: string;
  deliveryId: string;
  quantity: number;
  unitPrice: number;
  fees: TransactionFees;
}

const isNonNegativeInteger = (value: number): boolean =>
  Number.isInteger(value) && value >= 0;

const isStatus = (value: string): value is TransactionStatus =>
  (TRANSACTION_STATUSES as readonly string[]).includes(value);

/** A purchase of a product, paid by card, in COP (whole pesos). */
export class Transaction {
  private constructor(private readonly props: TransactionProps) {}

  /** Starts a new purchase in PENDING and computes its total. */
  static open(
    input: OpenTransactionInput,
  ): Result<Transaction, TransactionError> {
    const { quantity, unitPrice, fees } = input;

    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > MAX_QUANTITY_PER_TRANSACTION
    ) {
      return err(
        invalidTransaction(
          `quantity must be an integer between 1 and ${MAX_QUANTITY_PER_TRANSACTION}`,
        ),
      );
    }

    return Transaction.restore({
      id: input.id,
      productId: input.productId,
      customerId: input.customerId,
      deliveryId: input.deliveryId,
      quantity,
      unitPrice,
      baseFee: fees.baseFee,
      deliveryFee: fees.deliveryFee,
      total: unitPrice * quantity + fees.baseFee + fees.deliveryFee,
      status: 'PENDING',
      providerTransactionId: null,
    });
  }

  /** Rebuilds a transaction from stored data, checking it is consistent. */
  static restore(
    props: TransactionProps,
  ): Result<Transaction, TransactionError> {
    if (!Number.isInteger(props.quantity) || props.quantity < 1) {
      return err(invalidTransaction('quantity must be a positive integer'));
    }
    const amounts = [props.unitPrice, props.baseFee, props.deliveryFee];
    if (!amounts.every(isNonNegativeInteger) || props.unitPrice === 0) {
      return err(invalidTransaction('amounts must be integers in COP'));
    }
    const expectedTotal =
      props.unitPrice * props.quantity + props.baseFee + props.deliveryFee;
    if (props.total !== expectedTotal) {
      return err(invalidTransaction('total does not match its amounts'));
    }
    if (!isStatus(props.status)) {
      return err(invalidTransaction(`unknown status ${String(props.status)}`));
    }
    return ok(new Transaction({ ...props }));
  }

  get id(): string {
    return this.props.id;
  }

  /** Our unique reference sent to the payment provider. */
  get reference(): string {
    return this.props.id;
  }

  get productId(): string {
    return this.props.productId;
  }

  get customerId(): string {
    return this.props.customerId;
  }

  get deliveryId(): string {
    return this.props.deliveryId;
  }

  get quantity(): number {
    return this.props.quantity;
  }

  get unitPrice(): number {
    return this.props.unitPrice;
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
    return { ...this.props };
  }
}

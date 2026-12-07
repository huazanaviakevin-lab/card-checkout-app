import { randomUUID } from 'crypto';
import { Customer } from '../../domain/customer/customer';
import { Delivery } from '../../domain/delivery/delivery';
import { Product } from '../../domain/product/product';
import {
  Transaction,
  TransactionFees,
} from '../../domain/transaction/transaction';
import {
  insufficientStock,
  invalidTransaction,
  transactionAlreadyExists,
  transactionCustomerNotFound,
  transactionDeliveryNotFound,
  TransactionError,
  transactionProductNotFound,
  transactionRepositoryError,
} from '../../domain/transaction/transaction.errors';
import {
  andThenAsync,
  AsyncResult,
  err,
  fromEffect,
  fromPromise,
  ok,
  Result,
} from '../../shared/result';
import { CustomerRepository } from '../ports/customer.repository';
import { DeliveryRepository } from '../ports/delivery.repository';
import { PaymentGateway } from '../ports/payment-gateway';
import { ProductRepository } from '../ports/product.repository';
import { TransactionRepository } from '../ports/transaction.repository';
import { SettleTransaction } from './settle-transaction';

export interface CreateTransactionItemInput {
  productId: string;
  quantity: number;
}

export interface CreateTransactionInput {
  /**
   * Optional id chosen by the client, so it knows the transaction before the
   * answer arrives and can follow it after a page refresh.
   */
  id?: string;
  items: CreateTransactionItemInput[];
  customerId: string;
  deliveryId: string;
  cardToken: string;
  installments: number;
  acceptanceToken: string;
  acceptPersonalAuth: string;
}

interface PurchaseContext {
  products: Product[];
  customer: Customer;
  delivery: Delivery;
}

const collect = <T, E>(results: Result<T, E>[]): Result<T[], E> =>
  results.reduce<Result<T[], E>>(
    (all, result) => all.andThen((values) => result.map((v) => [...values, v])),
    ok([]),
  );

export class CreateTransactionUseCase {
  constructor(
    private readonly transactions: TransactionRepository,
    private readonly products: ProductRepository,
    private readonly customers: CustomerRepository,
    private readonly deliveries: DeliveryRepository,
    private readonly gateway: PaymentGateway,
    private readonly settle: SettleTransaction,
    private readonly fees: TransactionFees,
    private readonly generateId: () => string = randomUUID,
  ) {}

  async execute(
    input: CreateTransactionInput,
  ): AsyncResult<Transaction, TransactionError> {
    const id = input.id ?? this.generateId();
    const context = await andThenAsync(await this.ensureNewId(id), () =>
      this.loadContext(input),
    );

    return andThenAsync(context, (ctx) =>
      andThenAsync(
        andThenAsync(this.openTransaction(id, ctx, input), (opened) =>
          this.save(opened),
        ),
        (saved) => this.charge(saved, ctx.customer, input),
      ),
    );
  }

  /** A repeated id means the same payment was sent twice: never charge twice. */
  private async ensureNewId(id: string): AsyncResult<string, TransactionError> {
    const existing = await fromPromise(
      this.transactions.findById(id),
      transactionRepositoryError,
    );
    return existing.andThen((found) =>
      found ? err(transactionAlreadyExists(id)) : ok(id),
    );
  }

  private async loadContext(
    input: CreateTransactionInput,
  ): AsyncResult<PurchaseContext, TransactionError> {
    const [products, customer, delivery] = await Promise.all([
      Promise.all(
        input.items.map(({ productId }) =>
          this.find(this.products.findById(productId), () =>
            transactionProductNotFound(productId),
          ),
        ),
      ).then(collect),
      this.find(this.customers.findById(input.customerId), () =>
        transactionCustomerNotFound(input.customerId),
      ),
      this.find(this.deliveries.findById(input.deliveryId), () =>
        transactionDeliveryNotFound(input.deliveryId),
      ),
    ]);

    return products.andThen((p) =>
      customer.andThen((c) =>
        delivery.map((d) => ({ products: p, customer: c, delivery: d })),
      ),
    );
  }

  private async find<T>(
    query: Promise<T | null>,
    notFound: () => TransactionError,
  ): AsyncResult<T, TransactionError> {
    const found = await fromPromise(query, transactionRepositoryError);
    return found.andThen((value) =>
      value ? ok<T, TransactionError>(value) : err(notFound()),
    );
  }

  private openTransaction(
    id: string,
    { products, customer, delivery }: PurchaseContext,
    input: CreateTransactionInput,
  ): Result<Transaction, TransactionError> {
    if (delivery.customerId !== customer.id) {
      return err(
        invalidTransaction('delivery does not belong to the customer'),
      );
    }
    if (delivery.status !== 'PENDING') {
      return err(invalidTransaction('delivery is already assigned'));
    }

    return Transaction.open({
      id,
      customerId: customer.id,
      deliveryId: delivery.id,
      items: input.items.map((item, index) => ({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: products[index].price,
      })),
      fees: this.fees,
    }).andThen((transaction) => {
      const short = input.items.findIndex(
        (item, index) => products[index].stock < item.quantity,
      );
      return short === -1
        ? ok(transaction)
        : err(
            insufficientStock(
              products[short].id,
              products[short].stock,
              input.items[short].quantity,
            ),
          );
    });
  }

  private save(
    transaction: Transaction,
  ): AsyncResult<Transaction, TransactionError> {
    return fromEffect(
      this.transactions.save(transaction),
      transaction,
      transactionRepositoryError,
    );
  }

  private async charge(
    transaction: Transaction,
    customer: Customer,
    input: CreateTransactionInput,
  ): AsyncResult<Transaction, TransactionError> {
    const payment = await fromPromise(
      this.gateway.payWithCard({
        reference: transaction.reference,
        amountInCents: transaction.amountInCents,
        customerEmail: customer.email,
        cardToken: input.cardToken,
        installments: input.installments,
        acceptanceToken: input.acceptanceToken,
        acceptPersonalAuth: input.acceptPersonalAuth,
      }),
      (cause) => cause,
    );

    if (payment.isErr()) {
      return this.settle.execute(transaction, 'ERROR');
    }

    const { id, status } = payment.value;
    return andThenAsync(
      andThenAsync(transaction.linkToProvider(id), (linked) =>
        this.update(linked),
      ),
      (linked) => this.settle.execute(linked, status),
    );
  }

  private update(
    transaction: Transaction,
  ): AsyncResult<Transaction, TransactionError> {
    return fromEffect(
      this.transactions.update(transaction),
      transaction,
      transactionRepositoryError,
    );
  }
}

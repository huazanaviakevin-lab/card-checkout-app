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

export interface CreateTransactionInput {
  productId: string;
  quantity: number;
  customerId: string;
  deliveryId: string;
  cardToken: string;
  installments: number;
  acceptanceToken: string;
  acceptPersonalAuth: string;
}

interface PurchaseContext {
  product: Product;
  customer: Customer;
  delivery: Delivery;
}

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
    const context = await this.loadContext(input);

    return andThenAsync(context, (ctx) =>
      andThenAsync(
        andThenAsync(this.openTransaction(ctx, input), (opened) =>
          this.save(opened),
        ),
        (saved) => this.charge(saved, ctx.customer, input),
      ),
    );
  }

  private async loadContext(
    input: CreateTransactionInput,
  ): AsyncResult<PurchaseContext, TransactionError> {
    const [product, customer, delivery] = await Promise.all([
      this.find(this.products.findById(input.productId), () =>
        transactionProductNotFound(input.productId),
      ),
      this.find(this.customers.findById(input.customerId), () =>
        transactionCustomerNotFound(input.customerId),
      ),
      this.find(this.deliveries.findById(input.deliveryId), () =>
        transactionDeliveryNotFound(input.deliveryId),
      ),
    ]);

    return product.andThen((p) =>
      customer.andThen((c) =>
        delivery.map((d) => ({ product: p, customer: c, delivery: d })),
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
    { product, customer, delivery }: PurchaseContext,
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
      id: this.generateId(),
      productId: product.id,
      customerId: customer.id,
      deliveryId: delivery.id,
      quantity: input.quantity,
      unitPrice: product.price,
      fees: this.fees,
    }).andThen((transaction) =>
      product.stock < transaction.quantity
        ? err(insufficientStock(product.id, product.stock, input.quantity))
        : ok(transaction),
    );
  }

  private async save(
    transaction: Transaction,
  ): AsyncResult<Transaction, TransactionError> {
    const saved = await fromPromise(
      this.transactions.save(transaction),
      transactionRepositoryError,
    );
    return saved.map(() => transaction);
  }

  /**
   * Charges the card. If the provider cannot be reached or rejects the
   * request, the transaction ends in ERROR instead of failing the call:
   * it already exists and the customer must see its final status.
   */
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

  private async update(
    transaction: Transaction,
  ): AsyncResult<Transaction, TransactionError> {
    const updated = await fromPromise(
      this.transactions.update(transaction),
      transactionRepositoryError,
    );
    return updated.map(() => transaction);
  }
}

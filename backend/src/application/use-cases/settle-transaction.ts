import {
  Transaction,
  TransactionStatus,
} from '../../domain/transaction/transaction';
import {
  TransactionError,
  transactionRepositoryError,
} from '../../domain/transaction/transaction.errors';
import { andThenAsync, AsyncResult, fromEffect, ok } from '../../shared/result';
import { DeliveryRepository } from '../ports/delivery.repository';
import { ProductRepository } from '../ports/product.repository';
import { TransactionRepository } from '../ports/transaction.repository';

/**
 * Applies the payment result to a pending transaction: stores the final
 * status and, when approved, takes the units of every product out of stock and assigns
 * the delivery. Shared by the create and get use cases.
 */
export class SettleTransaction {
  constructor(
    private readonly transactions: TransactionRepository,
    private readonly products: ProductRepository,
    private readonly deliveries: DeliveryRepository,
  ) {}

  execute(
    transaction: Transaction,
    paymentStatus: TransactionStatus,
  ): AsyncResult<Transaction, TransactionError> {
    if (paymentStatus === 'PENDING' || !transaction.isPending()) {
      return Promise.resolve(ok(transaction));
    }

    return andThenAsync(
      andThenAsync(transaction.complete(paymentStatus), (completed) =>
        this.update(completed),
      ),
      (completed) =>
        completed.isApproved() ? this.fulfil(completed) : ok(completed),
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

  private fulfil(
    transaction: Transaction,
  ): AsyncResult<Transaction, TransactionError> {
    return fromEffect(
      (async () => {
        await this.products.decreaseStock(
          transaction.items.map(({ productId, quantity }) => ({
            productId,
            quantity,
          })),
        );
        const delivery = await this.deliveries.findById(transaction.deliveryId);
        if (delivery) {
          await this.deliveries.update(delivery.assign());
        }
      })(),
      transaction,
      transactionRepositoryError,
    );
  }
}

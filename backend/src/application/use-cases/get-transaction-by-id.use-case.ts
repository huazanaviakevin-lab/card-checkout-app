import { Transaction } from '../../domain/transaction/transaction';
import {
  TransactionError,
  transactionNotFound,
  transactionRepositoryError,
} from '../../domain/transaction/transaction.errors';
import {
  andThenAsync,
  AsyncResult,
  err,
  fromPromise,
  ok,
} from '../../shared/result';
import { PaymentGateway } from '../ports/payment-gateway';
import { TransactionRepository } from '../ports/transaction.repository';
import { SettleTransaction } from './settle-transaction';

/**
 * Returns a transaction. While it is still PENDING it asks the provider
 * for the latest status first, so the frontend can poll this endpoint
 * (also after a page refresh) until the payment is final.
 */
export class GetTransactionByIdUseCase {
  constructor(
    private readonly transactions: TransactionRepository,
    private readonly gateway: PaymentGateway,
    private readonly settle: SettleTransaction,
  ) {}

  async execute(id: string): AsyncResult<Transaction, TransactionError> {
    const found = await fromPromise(
      this.transactions.findById(id),
      transactionRepositoryError,
    );
    return andThenAsync(
      found.andThen((transaction) =>
        transaction ? ok(transaction) : err(transactionNotFound(id)),
      ),
      (transaction) => this.refresh(transaction),
    );
  }

  private async refresh(
    transaction: Transaction,
  ): AsyncResult<Transaction, TransactionError> {
    const providerId = transaction.providerTransactionId;
    if (!transaction.isPending() || !providerId) {
      return ok(transaction);
    }

    const payment = await fromPromise(
      this.gateway.findPayment(providerId),
      (cause) => cause,
    );
    return payment.isOk()
      ? this.settle.execute(transaction, payment.value.status)
      : ok(transaction);
  }
}

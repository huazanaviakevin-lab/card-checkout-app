import { Transaction } from '../../../domain/transaction/transaction';
import { TransactionOrmEntity } from '../entities/transaction.orm-entity';

export const toDomainTransaction = (row: TransactionOrmEntity): Transaction =>
  Transaction.restore({
    id: row.id,
    productId: row.productId,
    customerId: row.customerId,
    deliveryId: row.deliveryId,
    quantity: row.quantity,
    unitPrice: row.unitPrice,
    baseFee: row.baseFee,
    deliveryFee: row.deliveryFee,
    total: row.total,
    status: row.status,
    providerTransactionId: row.providerTransactionId,
  }).match({
    ok: (transaction) => transaction,
    err: (error) => {
      throw new Error(
        `Invalid transaction row ${row.id}: ${JSON.stringify(error)}`,
      );
    },
  });

export const toTransactionRow = (
  transaction: Transaction,
): Partial<TransactionOrmEntity> => ({ ...transaction.toPrimitives() });

import { Transaction } from '../../../domain/transaction/transaction';
import { TransactionItemOrmEntity } from '../entities/transaction-item.orm-entity';
import { TransactionOrmEntity } from '../entities/transaction.orm-entity';

export const toDomainTransaction = (row: TransactionOrmEntity): Transaction =>
  Transaction.restore({
    id: row.id,
    customerId: row.customerId,
    deliveryId: row.deliveryId,
    items: (row.items ?? []).map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
    })),
    subtotal: row.subtotal,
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
): Partial<TransactionOrmEntity> => {
  const { items: _items, ...row } = transaction.toPrimitives();
  return row;
};

export const toTransactionItemRows = (
  transaction: Transaction,
): Partial<TransactionItemOrmEntity>[] =>
  transaction.items.map((item) => ({ transactionId: transaction.id, ...item }));

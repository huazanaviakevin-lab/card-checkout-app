import {
  insufficientStock,
  invalidTransaction,
  transactionCustomerNotFound,
  transactionDeliveryNotFound,
  transactionNotFound,
  transactionProductNotFound,
  transactionRepositoryError,
} from './transaction.errors';

describe('transaction errors', () => {
  it('builds each error with its data', () => {
    const cause = new Error('db');

    expect(invalidTransaction('bad')).toEqual({
      type: 'INVALID_TRANSACTION',
      reason: 'bad',
    });
    expect(transactionNotFound('t1')).toEqual({
      type: 'TRANSACTION_NOT_FOUND',
      transactionId: 't1',
    });
    expect(transactionProductNotFound('p1')).toEqual({
      type: 'TRANSACTION_PRODUCT_NOT_FOUND',
      productId: 'p1',
    });
    expect(transactionCustomerNotFound('c1')).toEqual({
      type: 'TRANSACTION_CUSTOMER_NOT_FOUND',
      customerId: 'c1',
    });
    expect(transactionDeliveryNotFound('d1')).toEqual({
      type: 'TRANSACTION_DELIVERY_NOT_FOUND',
      deliveryId: 'd1',
    });
    expect(insufficientStock('p1', 1, 3)).toEqual({
      type: 'INSUFFICIENT_STOCK',
      productId: 'p1',
      available: 1,
      requested: 3,
    });
    expect(transactionRepositoryError(cause)).toEqual({
      type: 'TRANSACTION_REPOSITORY_ERROR',
      cause,
    });
  });
});

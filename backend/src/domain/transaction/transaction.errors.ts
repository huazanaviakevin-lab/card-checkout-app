export type TransactionError =
  | { type: 'INVALID_TRANSACTION'; reason: string }
  | { type: 'TRANSACTION_NOT_FOUND'; transactionId: string }
  | { type: 'TRANSACTION_ALREADY_EXISTS'; transactionId: string }
  | { type: 'TRANSACTION_PRODUCT_NOT_FOUND'; productId: string }
  | { type: 'TRANSACTION_CUSTOMER_NOT_FOUND'; customerId: string }
  | { type: 'TRANSACTION_DELIVERY_NOT_FOUND'; deliveryId: string }
  | {
      type: 'INSUFFICIENT_STOCK';
      productId: string;
      available: number;
      requested: number;
    }
  | { type: 'TRANSACTION_REPOSITORY_ERROR'; cause: unknown };

export const invalidTransaction = (reason: string): TransactionError => ({
  type: 'INVALID_TRANSACTION',
  reason,
});

export const transactionNotFound = (
  transactionId: string,
): TransactionError => ({
  type: 'TRANSACTION_NOT_FOUND',
  transactionId,
});

export const transactionAlreadyExists = (
  transactionId: string,
): TransactionError => ({
  type: 'TRANSACTION_ALREADY_EXISTS',
  transactionId,
});

export const transactionProductNotFound = (
  productId: string,
): TransactionError => ({
  type: 'TRANSACTION_PRODUCT_NOT_FOUND',
  productId,
});

export const transactionCustomerNotFound = (
  customerId: string,
): TransactionError => ({
  type: 'TRANSACTION_CUSTOMER_NOT_FOUND',
  customerId,
});

export const transactionDeliveryNotFound = (
  deliveryId: string,
): TransactionError => ({
  type: 'TRANSACTION_DELIVERY_NOT_FOUND',
  deliveryId,
});

export const insufficientStock = (
  productId: string,
  available: number,
  requested: number,
): TransactionError => ({
  type: 'INSUFFICIENT_STOCK',
  productId,
  available,
  requested,
});

export const transactionRepositoryError = (
  cause: unknown,
): TransactionError => ({
  type: 'TRANSACTION_REPOSITORY_ERROR',
  cause,
});

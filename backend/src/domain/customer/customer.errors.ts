export type CustomerError =
  | { type: 'INVALID_CUSTOMER'; reason: string }
  | { type: 'CUSTOMER_NOT_FOUND'; customerId: string }
  | { type: 'CUSTOMER_REPOSITORY_ERROR'; cause: unknown };

export const invalidCustomer = (reason: string): CustomerError => ({
  type: 'INVALID_CUSTOMER',
  reason,
});

export const customerNotFound = (customerId: string): CustomerError => ({
  type: 'CUSTOMER_NOT_FOUND',
  customerId,
});

export const customerRepositoryError = (cause: unknown): CustomerError => ({
  type: 'CUSTOMER_REPOSITORY_ERROR',
  cause,
});

export type DeliveryError =
  | { type: 'INVALID_DELIVERY'; reason: string }
  | { type: 'DELIVERY_NOT_FOUND'; deliveryId: string }
  | { type: 'DELIVERY_CUSTOMER_NOT_FOUND'; customerId: string }
  | { type: 'DELIVERY_REPOSITORY_ERROR'; cause: unknown };

export const invalidDelivery = (reason: string): DeliveryError => ({
  type: 'INVALID_DELIVERY',
  reason,
});

export const deliveryNotFound = (deliveryId: string): DeliveryError => ({
  type: 'DELIVERY_NOT_FOUND',
  deliveryId,
});

export const deliveryCustomerNotFound = (
  customerId: string,
): DeliveryError => ({
  type: 'DELIVERY_CUSTOMER_NOT_FOUND',
  customerId,
});

export const deliveryRepositoryError = (cause: unknown): DeliveryError => ({
  type: 'DELIVERY_REPOSITORY_ERROR',
  cause,
});

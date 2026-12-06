import {
  deliveryCustomerNotFound,
  deliveryNotFound,
  deliveryRepositoryError,
  invalidDelivery,
} from './delivery.errors';

describe('delivery errors', () => {
  it('builds an invalid delivery error', () => {
    expect(invalidDelivery('bad city')).toEqual({
      type: 'INVALID_DELIVERY',
      reason: 'bad city',
    });
  });

  it('builds a not found error', () => {
    expect(deliveryNotFound('abc')).toEqual({
      type: 'DELIVERY_NOT_FOUND',
      deliveryId: 'abc',
    });
  });

  it('builds a customer not found error', () => {
    expect(deliveryCustomerNotFound('xyz')).toEqual({
      type: 'DELIVERY_CUSTOMER_NOT_FOUND',
      customerId: 'xyz',
    });
  });

  it('builds a repository error', () => {
    const cause = new Error('db down');
    expect(deliveryRepositoryError(cause)).toEqual({
      type: 'DELIVERY_REPOSITORY_ERROR',
      cause,
    });
  });
});

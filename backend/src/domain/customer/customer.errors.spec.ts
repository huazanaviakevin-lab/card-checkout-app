import {
  customerNotFound,
  customerRepositoryError,
  invalidCustomer,
} from './customer.errors';

describe('customer errors', () => {
  it('builds an invalid customer error', () => {
    expect(invalidCustomer('bad email')).toEqual({
      type: 'INVALID_CUSTOMER',
      reason: 'bad email',
    });
  });

  it('builds a not found error', () => {
    expect(customerNotFound('abc')).toEqual({
      type: 'CUSTOMER_NOT_FOUND',
      customerId: 'abc',
    });
  });

  it('builds a repository error', () => {
    const cause = new Error('db down');
    expect(customerRepositoryError(cause)).toEqual({
      type: 'CUSTOMER_REPOSITORY_ERROR',
      cause,
    });
  });
});

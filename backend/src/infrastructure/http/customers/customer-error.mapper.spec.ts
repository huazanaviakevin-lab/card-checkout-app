import {
  BadRequestException,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  customerNotFound,
  customerRepositoryError,
  invalidCustomer,
} from '../../../domain/customer/customer.errors';
import { toCustomerHttpException } from './customer-error.mapper';

describe('toCustomerHttpException', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('maps INVALID_CUSTOMER to 400 with the reason', () => {
    const exception = toCustomerHttpException(invalidCustomer('bad email'));

    expect(exception).toBeInstanceOf(BadRequestException);
    expect(exception.message).toBe('bad email');
  });

  it('maps CUSTOMER_NOT_FOUND to 404', () => {
    expect(toCustomerHttpException(customerNotFound('abc'))).toBeInstanceOf(
      NotFoundException,
    );
  });

  it('maps CUSTOMER_REPOSITORY_ERROR to 500 with a generic message', () => {
    const exception = toCustomerHttpException(
      customerRepositoryError(new Error('db')),
    );

    expect(exception).toBeInstanceOf(InternalServerErrorException);
    expect(exception.message).toBe('Could not process the customer');
  });
});

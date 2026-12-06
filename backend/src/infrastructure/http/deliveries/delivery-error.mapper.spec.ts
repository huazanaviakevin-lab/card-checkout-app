import {
  BadRequestException,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  deliveryCustomerNotFound,
  deliveryNotFound,
  deliveryRepositoryError,
  invalidDelivery,
} from '../../../domain/delivery/delivery.errors';
import { toDeliveryHttpException } from './delivery-error.mapper';

describe('toDeliveryHttpException', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('maps INVALID_DELIVERY to 400 with the reason', () => {
    const exception = toDeliveryHttpException(invalidDelivery('bad city'));

    expect(exception).toBeInstanceOf(BadRequestException);
    expect(exception.message).toBe('bad city');
  });

  it('maps DELIVERY_NOT_FOUND to 404', () => {
    const exception = toDeliveryHttpException(deliveryNotFound('abc'));

    expect(exception).toBeInstanceOf(NotFoundException);
    expect(exception.message).toBe('Delivery abc not found');
  });

  it('maps DELIVERY_CUSTOMER_NOT_FOUND to 404', () => {
    const exception = toDeliveryHttpException(deliveryCustomerNotFound('xyz'));

    expect(exception).toBeInstanceOf(NotFoundException);
    expect(exception.message).toBe('Customer xyz not found');
  });

  it('maps DELIVERY_REPOSITORY_ERROR to 500 with a generic message', () => {
    const exception = toDeliveryHttpException(
      deliveryRepositoryError(new Error('db')),
    );

    expect(exception).toBeInstanceOf(InternalServerErrorException);
    expect(exception.message).toBe('Could not process the delivery');
  });
});

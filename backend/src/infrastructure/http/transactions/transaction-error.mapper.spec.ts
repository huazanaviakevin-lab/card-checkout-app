import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  insufficientStock,
  invalidTransaction,
  transactionAlreadyExists,
  transactionCustomerNotFound,
  transactionDeliveryNotFound,
  transactionNotFound,
  transactionProductNotFound,
  transactionRepositoryError,
} from '../../../domain/transaction/transaction.errors';
import { toTransactionHttpException } from './transaction-error.mapper';

describe('toTransactionHttpException', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    [invalidTransaction('bad'), BadRequestException, 'bad'],
    [transactionNotFound('t1'), NotFoundException, 'Transaction t1 not found'],
    [
      transactionAlreadyExists('t1'),
      ConflictException,
      'Transaction t1 already exists',
    ],
    [
      transactionProductNotFound('p1'),
      NotFoundException,
      'Product p1 not found',
    ],
    [
      transactionCustomerNotFound('c1'),
      NotFoundException,
      'Customer c1 not found',
    ],
    [
      transactionDeliveryNotFound('d1'),
      NotFoundException,
      'Delivery d1 not found',
    ],
    [
      insufficientStock('p1', 2, 5),
      ConflictException,
      'Only 2 units left of product p1',
    ],
    [
      transactionRepositoryError(new Error('db')),
      InternalServerErrorException,
      'Could not process the transaction',
    ],
  ])('maps %j', (error, exceptionType, message) => {
    const exception = toTransactionHttpException(error);

    expect(exception).toBeInstanceOf(exceptionType);
    expect(exception.message).toBe(message);
  });
});

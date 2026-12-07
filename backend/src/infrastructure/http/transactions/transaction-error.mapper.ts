import {
  BadRequestException,
  ConflictException,
  HttpException,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { TransactionError } from '../../../domain/transaction/transaction.errors';

const logger = new Logger('TransactionsController');

export const toTransactionHttpException = (
  error: TransactionError,
): HttpException => {
  switch (error.type) {
    case 'INVALID_TRANSACTION':
      return new BadRequestException(error.reason);
    case 'TRANSACTION_NOT_FOUND':
      return new NotFoundException(
        `Transaction ${error.transactionId} not found`,
      );
    case 'TRANSACTION_ALREADY_EXISTS':
      return new ConflictException(
        `Transaction ${error.transactionId} already exists`,
      );
    case 'TRANSACTION_PRODUCT_NOT_FOUND':
      return new NotFoundException(`Product ${error.productId} not found`);
    case 'TRANSACTION_CUSTOMER_NOT_FOUND':
      return new NotFoundException(`Customer ${error.customerId} not found`);
    case 'TRANSACTION_DELIVERY_NOT_FOUND':
      return new NotFoundException(`Delivery ${error.deliveryId} not found`);
    case 'INSUFFICIENT_STOCK':
      return new ConflictException(
        `Only ${error.available} units left of product ${error.productId}`,
      );
    case 'TRANSACTION_REPOSITORY_ERROR':
      logger.error(String(error.cause));
      return new InternalServerErrorException(
        'Could not process the transaction',
      );
  }
};

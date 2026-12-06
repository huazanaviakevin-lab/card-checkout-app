import {
  BadRequestException,
  HttpException,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CustomerError } from '../../../domain/customer/customer.errors';
const logger = new Logger('CustomersController');
export const toCustomerHttpException = (
  error: CustomerError,
): HttpException => {
  switch (error.type) {
    case 'INVALID_CUSTOMER':
      return new BadRequestException(error.reason);
    case 'CUSTOMER_NOT_FOUND':
      return new NotFoundException(`Customer ${error.customerId} not found`);
    case 'CUSTOMER_REPOSITORY_ERROR':
      logger.error(JSON.stringify(error));
      return new InternalServerErrorException('Could not process the customer');
  }
};

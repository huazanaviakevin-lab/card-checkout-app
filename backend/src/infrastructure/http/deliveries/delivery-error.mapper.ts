import {
  BadRequestException,
  HttpException,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DeliveryError } from '../../../domain/delivery/delivery.errors';

const logger = new Logger('DeliveriesController');

export const toDeliveryHttpException = (
  error: DeliveryError,
): HttpException => {
  switch (error.type) {
    case 'INVALID_DELIVERY':
      return new BadRequestException(error.reason);
    case 'DELIVERY_NOT_FOUND':
      return new NotFoundException(`Delivery ${error.deliveryId} not found`);
    case 'DELIVERY_CUSTOMER_NOT_FOUND':
      return new NotFoundException(`Customer ${error.customerId} not found`);
    case 'DELIVERY_REPOSITORY_ERROR':
      logger.error(JSON.stringify(error));
      return new InternalServerErrorException('Could not process the delivery');
  }
};

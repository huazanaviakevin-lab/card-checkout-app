import {
  HttpException,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ProductError } from '../../../domain/product/product.errors';

const logger = new Logger('ProductsController');

/** Turns a failure-track ProductError into the matching HTTP error. */
export const toProductHttpException = (error: ProductError): HttpException => {
  switch (error.type) {
    case 'PRODUCT_NOT_FOUND':
      return new NotFoundException(`Product ${error.productId} not found`);
    case 'INVALID_PRODUCT':
    case 'PRODUCT_REPOSITORY_ERROR':
      // Internal details are logged, never sent to the client.
      logger.error(JSON.stringify(error));
      return new InternalServerErrorException('Could not load products');
  }
};

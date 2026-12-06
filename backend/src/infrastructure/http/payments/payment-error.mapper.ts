import {
  HttpException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PaymentError } from '../../../domain/payment/payment.errors';
const logger = new Logger('PaymentsController');
export const toPaymentHttpException = (error: PaymentError): HttpException => {
  logger.error(String(error.cause));
  return new ServiceUnavailableException(
    'The payment provider is not available, try again',
  );
};

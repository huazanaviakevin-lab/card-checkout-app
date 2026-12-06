import {
  PaymentError,
  paymentProviderUnavailable,
} from '../../domain/payment/payment.errors';
import { AsyncResult, fromPromise } from '../../shared/result';
import {
  AcceptanceTokens,
  PaymentGateway,
  PaymentPublicConfig,
} from '../ports/payment-gateway';

export type PaymentConfig = PaymentPublicConfig & AcceptanceTokens;
export class GetPaymentConfigUseCase {
  constructor(
    private readonly gateway: PaymentGateway,
    private readonly publicConfig: PaymentPublicConfig,
  ) {}

  async execute(): AsyncResult<PaymentConfig, PaymentError> {
    const tokens = await fromPromise(
      this.gateway.getAcceptanceTokens(),
      paymentProviderUnavailable,
    );
    return tokens.map((acceptance) => ({
      ...this.publicConfig,
      ...acceptance,
    }));
  }
}

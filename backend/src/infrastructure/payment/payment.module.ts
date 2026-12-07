import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  PAYMENT_GATEWAY,
  PAYMENT_PUBLIC_CONFIG,
  PaymentPublicConfig,
} from '../../application/ports/payment-gateway';
import { PaymentConfig } from '../../config/configuration';
import { HttpPaymentGateway } from './http-payment.gateway';
@Module({
  providers: [
    {
      provide: PAYMENT_GATEWAY,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new HttpPaymentGateway(config.getOrThrow<PaymentConfig>('payment')),
    },
    {
      provide: PAYMENT_PUBLIC_CONFIG,
      inject: [ConfigService],
      useFactory: (config: ConfigService): PaymentPublicConfig => {
        const payment = config.getOrThrow<PaymentConfig>('payment');
        return {
          publicKey: payment.publicKey,
          cardTokenUrl: `${payment.apiUrl}/tokens/cards`,
        };
      },
    },
  ],
  exports: [PAYMENT_GATEWAY, PAYMENT_PUBLIC_CONFIG],
})
export class PaymentModule {}

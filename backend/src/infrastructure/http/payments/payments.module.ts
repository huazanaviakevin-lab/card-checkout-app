import { Module } from '@nestjs/common';
import {
  PAYMENT_GATEWAY,
  PAYMENT_PUBLIC_CONFIG,
  PaymentGateway,
  PaymentPublicConfig,
} from '../../../application/ports/payment-gateway';
import { GetPaymentConfigUseCase } from '../../../application/use-cases/get-payment-config.use-case';
import { PaymentModule } from '../../payment/payment.module';
import { PaymentsController } from './payments.controller';

@Module({
  imports: [PaymentModule],
  controllers: [PaymentsController],
  providers: [
    {
      provide: GetPaymentConfigUseCase,
      inject: [PAYMENT_GATEWAY, PAYMENT_PUBLIC_CONFIG],
      useFactory: (
        gateway: PaymentGateway,
        publicConfig: PaymentPublicConfig,
      ) => new GetPaymentConfigUseCase(gateway, publicConfig),
    },
  ],
})
export class PaymentsModule {}

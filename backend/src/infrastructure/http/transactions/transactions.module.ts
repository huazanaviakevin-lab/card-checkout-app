import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  CUSTOMER_REPOSITORY,
  CustomerRepository,
} from '../../../application/ports/customer.repository';
import {
  DELIVERY_REPOSITORY,
  DeliveryRepository,
} from '../../../application/ports/delivery.repository';
import {
  CHECKOUT_FEES,
  PAYMENT_GATEWAY,
  PaymentGateway,
} from '../../../application/ports/payment-gateway';
import {
  PRODUCT_REPOSITORY,
  ProductRepository,
} from '../../../application/ports/product.repository';
import {
  TRANSACTION_REPOSITORY,
  TransactionRepository,
} from '../../../application/ports/transaction.repository';
import { CreateTransactionUseCase } from '../../../application/use-cases/create-transaction.use-case';
import { GetTransactionByIdUseCase } from '../../../application/use-cases/get-transaction-by-id.use-case';
import { SettleTransaction } from '../../../application/use-cases/settle-transaction';
import { FeesConfig, PaymentConfig } from '../../../config/configuration';
import { TransactionFees } from '../../../domain/transaction/transaction';
import { HttpPaymentGateway } from '../../payment/http-payment.gateway';
import { CustomerOrmEntity } from '../../persistence/entities/customer.orm-entity';
import { DeliveryOrmEntity } from '../../persistence/entities/delivery.orm-entity';
import { ProductOrmEntity } from '../../persistence/entities/product.orm-entity';
import { TransactionOrmEntity } from '../../persistence/entities/transaction.orm-entity';
import { TypeOrmCustomerRepository } from '../../persistence/repositories/typeorm-customer.repository';
import { TypeOrmDeliveryRepository } from '../../persistence/repositories/typeorm-delivery.repository';
import { TypeOrmProductRepository } from '../../persistence/repositories/typeorm-product.repository';
import { TypeOrmTransactionRepository } from '../../persistence/repositories/typeorm-transaction.repository';
import { TransactionsController } from './transactions.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TransactionOrmEntity,
      ProductOrmEntity,
      CustomerOrmEntity,
      DeliveryOrmEntity,
    ]),
  ],
  controllers: [TransactionsController],
  providers: [
    { provide: TRANSACTION_REPOSITORY, useClass: TypeOrmTransactionRepository },
    { provide: PRODUCT_REPOSITORY, useClass: TypeOrmProductRepository },
    { provide: CUSTOMER_REPOSITORY, useClass: TypeOrmCustomerRepository },
    { provide: DELIVERY_REPOSITORY, useClass: TypeOrmDeliveryRepository },
    {
      provide: PAYMENT_GATEWAY,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new HttpPaymentGateway(config.getOrThrow<PaymentConfig>('payment')),
    },
    {
      provide: CHECKOUT_FEES,
      inject: [ConfigService],
      useFactory: (config: ConfigService): TransactionFees =>
        config.getOrThrow<FeesConfig>('fees'),
    },
    {
      provide: SettleTransaction,
      inject: [TRANSACTION_REPOSITORY, PRODUCT_REPOSITORY, DELIVERY_REPOSITORY],
      useFactory: (
        transactions: TransactionRepository,
        products: ProductRepository,
        deliveries: DeliveryRepository,
      ) => new SettleTransaction(transactions, products, deliveries),
    },
    {
      provide: CreateTransactionUseCase,
      inject: [
        TRANSACTION_REPOSITORY,
        PRODUCT_REPOSITORY,
        CUSTOMER_REPOSITORY,
        DELIVERY_REPOSITORY,
        PAYMENT_GATEWAY,
        SettleTransaction,
        CHECKOUT_FEES,
      ],
      useFactory: (
        transactions: TransactionRepository,
        products: ProductRepository,
        customers: CustomerRepository,
        deliveries: DeliveryRepository,
        gateway: PaymentGateway,
        settle: SettleTransaction,
        fees: TransactionFees,
      ) =>
        new CreateTransactionUseCase(
          transactions,
          products,
          customers,
          deliveries,
          gateway,
          settle,
          fees,
        ),
    },
    {
      provide: GetTransactionByIdUseCase,
      inject: [TRANSACTION_REPOSITORY, PAYMENT_GATEWAY, SettleTransaction],
      useFactory: (
        transactions: TransactionRepository,
        gateway: PaymentGateway,
        settle: SettleTransaction,
      ) => new GetTransactionByIdUseCase(transactions, gateway, settle),
    },
  ],
})
export class TransactionsModule {}

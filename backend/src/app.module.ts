import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import configuration, { AppConfig } from './config/configuration';
import { envValidationSchema } from './config/env.validation';
import { CustomersModule } from './infrastructure/http/customers/customers.module';
import { DeliveriesModule } from './infrastructure/http/deliveries/deliveries.module';
import { HealthModule } from './infrastructure/http/health/health.module';
import { PaymentsModule } from './infrastructure/http/payments/payments.module';
import { ProductsModule } from './infrastructure/http/products/products.module';
import { TransactionsModule } from './infrastructure/http/transactions/transactions.module';
import { DatabaseModule } from './infrastructure/persistence/database.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      load: [configuration],
      validationSchema: envValidationSchema,
      validationOptions: { abortEarly: false },
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const throttle = config.getOrThrow<AppConfig['throttle']>('throttle');
        return [{ ttl: throttle.ttlMs, limit: throttle.limit }];
      },
    }),
    DatabaseModule,
    HealthModule,
    ProductsModule,
    CustomersModule,
    DeliveriesModule,
    TransactionsModule,
    PaymentsModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}

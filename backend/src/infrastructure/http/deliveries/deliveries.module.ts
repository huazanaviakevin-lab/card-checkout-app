import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  CUSTOMER_REPOSITORY,
  CustomerRepository,
} from '../../../application/ports/customer.repository';
import {
  DELIVERY_REPOSITORY,
  DeliveryRepository,
} from '../../../application/ports/delivery.repository';
import { CreateDeliveryUseCase } from '../../../application/use-cases/create-delivery.use-case';
import { GetDeliveryByIdUseCase } from '../../../application/use-cases/get-delivery-by-id.use-case';
import { CustomerOrmEntity } from '../../persistence/entities/customer.orm-entity';
import { DeliveryOrmEntity } from '../../persistence/entities/delivery.orm-entity';
import { TypeOrmCustomerRepository } from '../../persistence/repositories/typeorm-customer.repository';
import { TypeOrmDeliveryRepository } from '../../persistence/repositories/typeorm-delivery.repository';
import { DeliveriesController } from './deliveries.controller';

@Module({
  imports: [TypeOrmModule.forFeature([DeliveryOrmEntity, CustomerOrmEntity])],
  controllers: [DeliveriesController],
  providers: [
    { provide: DELIVERY_REPOSITORY, useClass: TypeOrmDeliveryRepository },
    { provide: CUSTOMER_REPOSITORY, useClass: TypeOrmCustomerRepository },
    {
      provide: CreateDeliveryUseCase,
      inject: [DELIVERY_REPOSITORY, CUSTOMER_REPOSITORY],
      useFactory: (
        deliveries: DeliveryRepository,
        customers: CustomerRepository,
      ) => new CreateDeliveryUseCase(deliveries, customers),
    },
    {
      provide: GetDeliveryByIdUseCase,
      inject: [DELIVERY_REPOSITORY],
      useFactory: (deliveries: DeliveryRepository) =>
        new GetDeliveryByIdUseCase(deliveries),
    },
  ],
})
export class DeliveriesModule {}

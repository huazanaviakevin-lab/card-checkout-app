import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  CUSTOMER_REPOSITORY,
  CustomerRepository,
} from '../../../application/ports/customer.repository';
import { CreateCustomerUseCase } from '../../../application/use-cases/create-customer.use-case';
import { GetCustomerByIdUseCase } from '../../../application/use-cases/get-customer-by-id.use-case';
import { CustomerOrmEntity } from '../../persistence/entities/customer.orm-entity';
import { TypeOrmCustomerRepository } from '../../persistence/repositories/typeorm-customer.repository';
import { CustomersController } from './customers.controller';

@Module({
  imports: [TypeOrmModule.forFeature([CustomerOrmEntity])],
  controllers: [CustomersController],
  providers: [
    { provide: CUSTOMER_REPOSITORY, useClass: TypeOrmCustomerRepository },
    {
      provide: CreateCustomerUseCase,
      inject: [CUSTOMER_REPOSITORY],
      useFactory: (repository: CustomerRepository) =>
        new CreateCustomerUseCase(repository),
    },
    {
      provide: GetCustomerByIdUseCase,
      inject: [CUSTOMER_REPOSITORY],
      useFactory: (repository: CustomerRepository) =>
        new GetCustomerByIdUseCase(repository),
    },
  ],
})
export class CustomersModule {}

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  PRODUCT_REPOSITORY,
  ProductRepository,
} from '../../../application/ports/product.repository';
import { GetProductByIdUseCase } from '../../../application/use-cases/get-product-by-id.use-case';
import { GetProductsUseCase } from '../../../application/use-cases/get-products.use-case';
import { ProductOrmEntity } from '../../persistence/entities/product.orm-entity';
import { TypeOrmProductRepository } from '../../persistence/repositories/typeorm-product.repository';
import { ProductsController } from './products.controller';

/**
 * Wires the products feature: binds the ProductRepository port to its
 * TypeORM adapter and builds the use cases (which stay framework-free).
 */
@Module({
  imports: [TypeOrmModule.forFeature([ProductOrmEntity])],
  controllers: [ProductsController],
  providers: [
    { provide: PRODUCT_REPOSITORY, useClass: TypeOrmProductRepository },
    {
      provide: GetProductsUseCase,
      inject: [PRODUCT_REPOSITORY],
      useFactory: (repository: ProductRepository) =>
        new GetProductsUseCase(repository),
    },
    {
      provide: GetProductByIdUseCase,
      inject: [PRODUCT_REPOSITORY],
      useFactory: (repository: ProductRepository) =>
        new GetProductByIdUseCase(repository),
    },
  ],
})
export class ProductsModule {}

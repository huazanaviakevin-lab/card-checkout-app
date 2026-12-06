import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  PRODUCT_REPOSITORY,
  ProductRepository,
} from '../../../application/ports/product.repository';
import { GetProductByIdUseCase } from '../../../application/use-cases/get-product-by-id.use-case';
import { GetProductImageUseCase } from '../../../application/use-cases/get-product-image.use-case';
import { GetProductsUseCase } from '../../../application/use-cases/get-products.use-case';
import { ProductOrmEntity } from '../../persistence/entities/product.orm-entity';
import { TypeOrmProductRepository } from '../../persistence/repositories/typeorm-product.repository';
import { ProductsController } from './products.controller';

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
    {
      provide: GetProductImageUseCase,
      inject: [PRODUCT_REPOSITORY],
      useFactory: (repository: ProductRepository) =>
        new GetProductImageUseCase(repository),
    },
  ],
})
export class ProductsModule {}

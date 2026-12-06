import { Product } from '../../domain/product/product';
import {
  ProductError,
  productRepositoryError,
} from '../../domain/product/product.errors';
import { AsyncResult, fromPromise } from '../../shared/result';
import { ProductRepository } from '../ports/product.repository';

/** Lists every product in the store with its available stock. */
export class GetProductsUseCase {
  constructor(private readonly products: ProductRepository) {}

  execute(): AsyncResult<Product[], ProductError> {
    return fromPromise(this.products.findAll(), productRepositoryError);
  }
}

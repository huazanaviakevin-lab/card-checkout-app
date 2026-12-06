import { Product } from '../../domain/product/product';
import {
  ProductError,
  productNotFound,
  productRepositoryError,
} from '../../domain/product/product.errors';
import {
  andThenAsync,
  AsyncResult,
  err,
  fromPromise,
  ok,
  Result,
} from '../../shared/result';
import { ProductRepository } from '../ports/product.repository';

/** Finds one product by its id. Fails with PRODUCT_NOT_FOUND if it does not exist. */
export class GetProductByIdUseCase {
  constructor(private readonly products: ProductRepository) {}

  execute(id: string): AsyncResult<Product, ProductError> {
    return andThenAsync(
      fromPromise(this.products.findById(id), productRepositoryError),
      (product) => this.ensureExists(id, product),
    );
  }

  private ensureExists(
    id: string,
    product: Product | null,
  ): Result<Product, ProductError> {
    return product ? ok(product) : err(productNotFound(id));
  }
}

import { ProductImage } from '../../domain/product/product-image';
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
} from '../../shared/result';
import { ProductRepository } from '../ports/product.repository';

/** Loads the image stored for a product. */
export class GetProductImageUseCase {
  constructor(private readonly products: ProductRepository) {}

  execute(productId: string): AsyncResult<ProductImage, ProductError> {
    return andThenAsync(
      fromPromise(this.products.findImage(productId), productRepositoryError),
      (image) => (image ? ok(image) : err(productNotFound(productId))),
    );
  }
}

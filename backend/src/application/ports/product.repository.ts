import { Product } from '../../domain/product/product';
import { ProductImage } from '../../domain/product/product-image';

/** Injection token for the ProductRepository port. */
export const PRODUCT_REPOSITORY = Symbol('PRODUCT_REPOSITORY');

/**
 * Port: what the application needs from product storage.
 * The persistence adapter implements it; use cases depend only on this.
 */
export interface ProductRepository {
  findAll(): Promise<Product[]>;
  findById(id: string): Promise<Product | null>;
  findImage(productId: string): Promise<ProductImage | null>;
  /**
   * Takes units out of stock only if enough are left.
   * Returns false when there was not enough stock.
   */
  decreaseStock(id: string, quantity: number): Promise<boolean>;
}

import { Product } from '../../../domain/product/product';

export class ProductResponse {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
}
export const toProductResponse = (product: Product): ProductResponse => ({
  id: product.id,
  name: product.name,
  description: product.description,
  price: product.price,
  stock: product.stock,
});

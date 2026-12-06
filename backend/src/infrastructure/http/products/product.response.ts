import { Product } from '../../../domain/product/product';

export interface ProductResponse {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  imageUrl: string;
}

/** Shapes a domain Product into the JSON returned by the API. */
export const toProductResponse = (product: Product): ProductResponse => ({
  id: product.id,
  name: product.name,
  description: product.description,
  price: product.price,
  stock: product.stock,
  imageUrl: product.imageUrl,
});

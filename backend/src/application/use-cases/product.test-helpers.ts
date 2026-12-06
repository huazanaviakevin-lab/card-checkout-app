import { Product, ProductProps } from '../../domain/product/product';
import { ProductRepository } from '../ports/product.repository';

export const buildProduct = (overrides: Partial<ProductProps> = {}): Product =>
  Product.create({
    id: '6f1c2b0e-3a4d-4c5e-9f60-7a8b9c0d1e2f',
    name: 'Wireless headphones',
    description: 'Bluetooth over-ear headphones',
    price: 189900,
    stock: 10,
    imageUrl: '/images/products/headphones.webp',
    ...overrides,
  }).unwrapOr(undefined as never);

/** In-memory fake of the ProductRepository port, for use case tests. */
export class InMemoryProductRepository implements ProductRepository {
  constructor(private readonly items: Product[] = []) {}

  findAll(): Promise<Product[]> {
    return Promise.resolve([...this.items]);
  }

  findById(id: string): Promise<Product | null> {
    return Promise.resolve(this.items.find((p) => p.id === id) ?? null);
  }
}

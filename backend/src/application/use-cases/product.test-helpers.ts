import { Product, ProductProps } from '../../domain/product/product';
import { ProductImage } from '../../domain/product/product-image';
import { ProductRepository } from '../ports/product.repository';

export const buildProduct = (overrides: Partial<ProductProps> = {}): Product =>
  Product.create({
    id: '6f1c2b0e-3a4d-4c5e-9f60-7a8b9c0d1e2f',
    name: 'Wireless headphones',
    description: 'Bluetooth over-ear headphones',
    price: 189900,
    stock: 10,
    ...overrides,
  }).unwrapOr(undefined as never);

/** In-memory fake of the ProductRepository port, for use case tests. */
export const PRODUCT_IMAGE: ProductImage = {
  mimeType: 'image/webp',
  content: Buffer.from('RIFF-webp-bytes'),
};

export class InMemoryProductRepository implements ProductRepository {
  constructor(
    readonly items: Product[] = [],
    private readonly image: ProductImage = PRODUCT_IMAGE,
  ) {}

  findAll(): Promise<Product[]> {
    return Promise.resolve([...this.items]);
  }

  findById(id: string): Promise<Product | null> {
    return Promise.resolve(this.items.find((p) => p.id === id) ?? null);
  }

  findImage(productId: string): Promise<ProductImage | null> {
    const exists = this.items.some((p) => p.id === productId);
    return Promise.resolve(exists ? this.image : null);
  }

  decreaseStock(id: string, quantity: number): Promise<boolean> {
    const index = this.items.findIndex((p) => p.id === id);
    const product = this.items[index];
    if (!product || product.stock < quantity) {
      return Promise.resolve(false);
    }
    this.items[index] = Product.create({
      ...product.toPrimitives(),
      stock: product.stock - quantity,
    }).unwrapOr(product);
    return Promise.resolve(true);
  }
}

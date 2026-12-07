import { Product, ProductProps } from '../../domain/product/product';
import { ProductImage } from '../../domain/product/product-image';
import { ProductRepository, StockDecrease } from '../ports/product.repository';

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
  decreaseStock(changes: StockDecrease[]): Promise<boolean> {
    const updated = [...this.items];
    for (const { productId, quantity } of changes) {
      const index = updated.findIndex((p) => p.id === productId);
      const product = updated[index];
      if (!product || product.stock < quantity) {
        return Promise.resolve(false);
      }
      updated[index] = Product.create({
        ...product.toPrimitives(),
        stock: product.stock - quantity,
      }).unwrapOr(product);
    }
    this.items.splice(0, this.items.length, ...updated);
    return Promise.resolve(true);
  }
}

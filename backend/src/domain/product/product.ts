import { err, ok, Result } from '../../shared/result';
import { normalizeText } from '../../shared/utils/text';
import { invalidProduct, ProductError } from './product.errors';

export interface ProductProps {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  imageUrl: string;
}
export class Product {
  private constructor(private readonly props: ProductProps) {}
  
  static create(props: ProductProps): Result<Product, ProductError> {
    const name = normalizeText(props.name);
    if (name.length === 0) {
      return err(invalidProduct('name must not be empty'));
    }
    if (!Number.isInteger(props.price) || props.price <= 0) {
      return err(invalidProduct('price must be a positive integer in COP'));
    }
    if (!Number.isInteger(props.stock) || props.stock < 0) {
      return err(invalidProduct('stock must be a non-negative integer'));
    }
    return ok(new Product({ ...props, name }));
  }

  get id(): string {
    return this.props.id;
  }

  get name(): string {
    return this.props.name;
  }

  get description(): string {
    return this.props.description;
  }

  get price(): number {
    return this.props.price;
  }

  get stock(): number {
    return this.props.stock;
  }

  get imageUrl(): string {
    return this.props.imageUrl;
  }

  isInStock(): boolean {
    return this.props.stock > 0;
  }

  toPrimitives(): ProductProps {
    return { ...this.props };
  }
}

import { err, ok, Result } from '../../shared/result';
import { invalidProduct, ProductError } from './product.errors';

export interface ProductProps {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  imageUrl: string;
}

/**
 * A product sold in the store. Prices are whole Colombian pesos (COP),
 * stored as integers to avoid floating point rounding errors.
 */
export class Product {
  private constructor(private readonly props: ProductProps) {}

  /** Creates a product after checking the business rules. */
  static create(props: ProductProps): Result<Product, ProductError> {
    if (props.name.trim().length === 0) {
      return err(invalidProduct('name must not be empty'));
    }
    if (!Number.isInteger(props.price) || props.price <= 0) {
      return err(invalidProduct('price must be a positive integer in COP'));
    }
    if (!Number.isInteger(props.stock) || props.stock < 0) {
      return err(invalidProduct('stock must be a non-negative integer'));
    }
    return ok(new Product({ ...props, name: props.name.trim() }));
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

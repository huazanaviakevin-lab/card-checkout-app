import { formatCOP } from '../../../shared/utils/currency';
import { Badge } from '../../../shared/ui/Badge/Badge';
import { Button } from '../../../shared/ui/Button/Button';
import { CartIcon } from '../../../shared/ui/icons/icons';
import type { Product } from '../product';
import { productImageUrl } from '../product-image';
import { stockLabel, stockTone } from '../stock-label';
import './ProductCard.css';

interface ProductCardProps {
  product: Product;
  onAddToCart?: (product: Product) => void;
  /** Units of this product already in the cart. */
  cartQuantity?: number;
  /** Most units of this product the cart accepts. */
  maxQuantity?: number;
}

const addLabel = (soldOut: boolean, full: boolean): string => {
  if (soldOut) return 'Agotado';
  return full ? 'Máximo en el carrito' : 'Agregar al carrito';
};

export function ProductCard({
  product,
  onAddToCart,
  cartQuantity = 0,
  maxQuantity = product.stock,
}: ProductCardProps) {
  const soldOut = product.stock === 0;
  const full = !soldOut && cartQuantity >= maxQuantity;
  const titleId = `product-${product.id}`;

  return (
    <article
      className={`product-card${soldOut ? ' product-card--sold-out' : ''}`}
      aria-labelledby={titleId}
    >
      <div className="product-card__media">
        <img
          className="product-card__image"
          src={productImageUrl(product.id)}
          alt={product.name}
          width={600}
          height={600}
          loading="lazy"
          decoding="async"
        />
        <Badge tone={stockTone(product.stock)} className="product-card__stock">
          {stockLabel(product.stock)}
        </Badge>
      </div>
      <div className="product-card__body">
        <h3 className="product-card__name" id={titleId}>
          {product.name}
        </h3>
        <p className="product-card__description">{product.description}</p>
        <p className="product-card__price">
          <span className="product-card__price-label">Precio</span>
          {formatCOP(product.price)}
        </p>
        {onAddToCart && (
          <>
            <Button
              className="product-card__buy"
              fullWidth
              icon={<CartIcon size={18} />}
              disabled={soldOut || full}
              aria-describedby={titleId}
              onClick={() => onAddToCart(product)}
            >
              {addLabel(soldOut, full)}
            </Button>
            <p className="product-card__in-cart" aria-live="polite">
              {cartQuantity > 0 && `${cartQuantity} en el carrito`}
            </p>
          </>
        )}
      </div>
    </article>
  );
}

import { formatCOP } from '../../../shared/utils/currency';
import { Badge } from '../../../shared/ui/Badge/Badge';
import type { Product } from '../product';
import { productImageUrl } from '../product-image';
import { stockLabel, stockTone } from '../stock-label';
import './ProductCard.css';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const soldOut = product.stock === 0;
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
      </div>
    </article>
  );
}

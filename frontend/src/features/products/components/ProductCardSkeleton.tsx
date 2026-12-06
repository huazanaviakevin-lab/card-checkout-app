import { Skeleton } from '../../../shared/ui/Skeleton/Skeleton';
import './ProductCard.css';

export function ProductCardSkeleton() {
  return (
    <div className="product-card" aria-hidden="true">
      <Skeleton className="product-card__image" />
      <div className="product-card__body">
        <Skeleton className="product-card-skeleton__line product-card-skeleton__line--title" />
        <Skeleton className="product-card-skeleton__line" />
        <Skeleton className="product-card-skeleton__line product-card-skeleton__line--short" />
        <Skeleton className="product-card-skeleton__line product-card-skeleton__line--price" />
      </div>
    </div>
  );
}

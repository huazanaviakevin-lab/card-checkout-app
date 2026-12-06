import type { ReactNode } from 'react';
import './ProductGrid.css';

interface ProductGridProps {
  children: ReactNode;
  'aria-hidden'?: boolean;
}

export function ProductGrid({ children, ...props }: ProductGridProps) {
  return (
    <ul className="product-grid" {...props}>
      {children}
    </ul>
  );
}

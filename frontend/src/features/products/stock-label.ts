import type { BadgeTone } from '../../shared/ui/Badge/Badge';

export const LOW_STOCK_THRESHOLD = 5;

export const stockLabel = (stock: number): string => {
  if (stock === 0) return 'Agotado';
  return stock === 1 ? '1 disponible' : `${stock} disponibles`;
};

export const stockTone = (stock: number): BadgeTone => {
  if (stock === 0) return 'danger';
  return stock <= LOW_STOCK_THRESHOLD ? 'warning' : 'success';
};

const copFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

/** Formats whole Colombian pesos, e.g. 189900 → "$ 189.900". */
export const formatCOP = (amount: number): string =>
  copFormatter.format(amount);

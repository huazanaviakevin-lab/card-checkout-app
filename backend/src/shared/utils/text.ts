/** "  Ana   María  " → "Ana María": trims and collapses repeated whitespace. */
export const normalizeText = (value: string): string =>
  value.trim().replace(/\s+/g, ' ');

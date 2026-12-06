import { formatCOP } from './currency';

const normalizeSpaces = (text: string) => text.replace(/\s/g, ' ');

describe('formatCOP', () => {
  it.each([
    [189900, '$ 189.900'],
    [1912000, '$ 1.912.000'],
    [0, '$ 0'],
  ])('formats %p as %p', (amount, expected) => {
    expect(normalizeSpaces(formatCOP(amount))).toBe(expected);
  });
});

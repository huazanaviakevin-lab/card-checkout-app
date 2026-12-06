import { normalizeText } from './text';

describe('normalizeText', () => {
  it.each([
    ['  Ana   María  Gómez ', 'Ana María Gómez'],
    ['Teclado\tmecánico\n', 'Teclado mecánico'],
    ['Mouse', 'Mouse'],
    ['   ', ''],
  ])('normalizes %j to %j', (input, expected) => {
    expect(normalizeText(input)).toBe(expected);
  });
});

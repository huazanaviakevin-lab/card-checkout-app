import { stockLabel, stockTone } from './stock-label';

describe('stockLabel', () => {
  it.each([
    [0, 'Agotado'],
    [1, '1 disponible'],
    [7, '7 disponibles'],
  ])('labels a stock of %i as "%s"', (stock, label) => {
    expect(stockLabel(stock)).toBe(label);
  });
});

describe('stockTone', () => {
  it.each([
    [0, 'danger'],
    [1, 'warning'],
    [5, 'warning'],
    [6, 'success'],
  ])('gives a stock of %i the "%s" tone', (stock, tone) => {
    expect(stockTone(stock)).toBe(tone);
  });
});

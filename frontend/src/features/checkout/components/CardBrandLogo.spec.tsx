import { render, screen } from '@testing-library/react';
import { CardBrandLogo } from './CardBrandLogo';

describe('CardBrandLogo', () => {
  it.each([
    ['VISA', 'VISA'],
    ['MASTERCARD', 'Mastercard'],
  ] as const)('draws the %s logo', (brand, name) => {
    render(<CardBrandLogo brand={brand} />);

    expect(screen.getByRole('img', { name })).not.toHaveClass(
      'card-brand--muted',
    );
  });

  it('can be shown muted', () => {
    render(<CardBrandLogo brand="VISA" muted />);

    expect(screen.getByRole('img')).toHaveClass('card-brand--muted');
  });
});

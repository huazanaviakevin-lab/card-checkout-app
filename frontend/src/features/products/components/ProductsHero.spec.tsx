import { render, screen } from '@testing-library/react';
import { ProductsHero } from './ProductsHero';

describe('ProductsHero', () => {
  it('shows the page title and the purchase highlights', () => {
    render(<ProductsHero />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Tecnología para tu día a día',
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });
});

import { render, screen } from '@testing-library/react';
import { PRODUCTS } from '../../../test/render';
import { ProductCard } from './ProductCard';

const [available, soldOut] = PRODUCTS;

describe('ProductCard', () => {
  it('shows the product data with the price in COP', () => {
    render(<ProductCard product={available} />);

    expect(
      screen.getByRole('article', { name: 'Audífonos inalámbricos' }),
    ).toBeInTheDocument();
    expect(screen.getByText(available.description)).toBeInTheDocument();
    expect(screen.getByText(/189\.900/)).toBeInTheDocument();
    expect(screen.getByText('15 disponibles')).toHaveClass('badge--success');
  });

  it('loads the image from the API', () => {
    render(<ProductCard product={available} />);

    expect(screen.getByRole('img', { name: available.name })).toHaveAttribute(
      'src',
      `http://api.test/api/v1/products/${available.id}/image`,
    );
  });

  it('marks a product without stock as sold out', () => {
    render(<ProductCard product={soldOut} />);

    expect(screen.getByText('Agotado')).toHaveClass('badge--danger');
    expect(screen.getByRole('article')).toHaveClass('product-card--sold-out');
  });
});

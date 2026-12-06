import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

  it('has no cart button when it cannot be bought', () => {
    render(<ProductCard product={available} />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('adds the product to the cart', async () => {
    const onAddToCart = jest.fn();
    render(<ProductCard product={available} onAddToCart={onAddToCart} />);

    const button = screen.getByRole('button', { name: 'Agregar al carrito' });
    expect(button).toHaveAccessibleDescription('Audífonos inalámbricos');

    await userEvent.click(button);

    expect(onAddToCart).toHaveBeenCalledWith(available);
  });

  it('shows how many units are already in the cart', () => {
    render(
      <ProductCard
        product={available}
        onAddToCart={jest.fn()}
        cartQuantity={2}
        maxQuantity={10}
      />,
    );

    expect(screen.getByText('2 en el carrito')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Agregar al carrito' }),
    ).toBeEnabled();
  });

  it('disables the button when the cart already has the maximum', () => {
    render(
      <ProductCard
        product={available}
        onAddToCart={jest.fn()}
        cartQuantity={10}
        maxQuantity={10}
      />,
    );

    expect(
      screen.getByRole('button', { name: 'Máximo en el carrito' }),
    ).toBeDisabled();
  });

  it('disables the button when the product is sold out', () => {
    render(<ProductCard product={soldOut} onAddToCart={jest.fn()} />);

    expect(screen.getByRole('button', { name: 'Agotado' })).toBeDisabled();
  });
});

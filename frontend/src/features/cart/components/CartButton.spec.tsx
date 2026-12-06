import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithStore } from '../../../test/render';
import { CartButton } from './CartButton';

describe('CartButton', () => {
  it('says the cart is empty without showing a count', () => {
    renderWithStore(<CartButton />);

    const button = screen.getByRole('button', { name: 'Carrito, 0 productos' });
    expect(button).not.toHaveTextContent(/\d/);
  });

  it('shows the units in the cart', () => {
    renderWithStore(<CartButton />, {
      preloadedState: {
        cart: {
          items: [
            { productId: 'p1', quantity: 2 },
            { productId: 'p2', quantity: 1 },
          ],
        },
      },
    });

    expect(
      screen.getByRole('button', { name: 'Carrito, 3 productos' }),
    ).toHaveTextContent('3');
  });

  it('uses the singular for one unit and opens the cart', async () => {
    const { store } = renderWithStore(<CartButton />, {
      preloadedState: { cart: { items: [{ productId: 'p1', quantity: 1 }] } },
    });

    await userEvent.click(
      screen.getByRole('button', { name: 'Carrito, 1 producto' }),
    );

    expect(store.getState().checkout.step).toBe('cart');
  });
});

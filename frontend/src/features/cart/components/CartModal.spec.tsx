import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { RootState } from '../../../app/store';
import { PRODUCTS, renderWithStore } from '../../../test/render';
import { initialCheckoutState } from '../../checkout/checkout.slice';
import { CartModal } from './CartModal';

const [headphones] = PRODUCTS;

const renderCart = (items: RootState['cart']['items']) => {
  const view = renderWithStore(<CartModal />, {
    preloadedState: {
      products: { items: PRODUCTS, status: 'succeeded', error: null },
      cart: { items },
      checkout: { ...initialCheckoutState, step: 'cart' },
    },
  });
  return { ...view, user: userEvent.setup() };
};

describe('CartModal', () => {
  it('renders nothing outside the cart step', () => {
    renderWithStore(<CartModal />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows an empty cart and goes back to the catalog', async () => {
    const { user, store } = renderCart([]);

    expect(screen.getByText('Tu carrito está vacío')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Ver productos' }));

    expect(store.getState().checkout.step).toBe('catalog');
  });

  it('lists the products with their totals and the subtotal', () => {
    renderCart([{ productId: headphones.id, quantity: 2 }]);

    const dialog = screen.getByRole('dialog', { name: 'Tu carrito' });
    const [line] = within(dialog).getAllByRole('listitem');
    expect(line).toHaveTextContent('Audífonos inalámbricos');
    expect(line).toHaveTextContent(/189\.900 c\/u/);
    expect(line).toHaveTextContent(/379\.800/);
    expect(dialog).toHaveTextContent(/Subtotal\s*\$\s*379\.800/);
  });

  it('changes the quantity of a product', async () => {
    const { user, store } = renderCart([
      { productId: headphones.id, quantity: 1 },
    ]);

    const stepper = screen.getByRole('group', {
      name: 'Cantidad de Audífonos inalámbricos',
    });
    await user.click(
      within(stepper).getByRole('button', { name: 'Aumentar cantidad' }),
    );

    expect(store.getState().cart.items[0].quantity).toBe(2);
  });

  it('removes a product', async () => {
    const { user, store } = renderCart([
      { productId: headphones.id, quantity: 1 },
    ]);

    await user.click(
      screen.getByRole('button', { name: 'Quitar Audífonos inalámbricos' }),
    );

    expect(store.getState().cart.items).toEqual([]);
    expect(screen.getByText('Tu carrito está vacío')).toBeInTheDocument();
  });

  it('continues to the card form', async () => {
    const { user, store } = renderCart([
      { productId: headphones.id, quantity: 1 },
    ]);

    await user.click(screen.getByRole('button', { name: 'Pagar con tarjeta' }));

    expect(store.getState().checkout.step).toBe('form');
  });
});

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithStore } from '../test/render';
import { App } from './App';

describe('App', () => {
  it('renders the products page inside the app layout', async () => {
    renderWithStore(<App />);

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Tecnología para tu día a día',
      }),
    ).toBeInTheDocument();
    expect(await screen.findAllByRole('article')).not.toHaveLength(0);
  });

  it('adds products to the cart and opens it from the header', async () => {
    const user = userEvent.setup();
    renderWithStore(<App />);

    const [addButton] = await screen.findAllByRole('button', {
      name: 'Agregar al carrito',
    });
    await user.click(addButton);
    await user.click(addButton);
    await user.click(
      screen.getByRole('button', { name: 'Carrito, 2 productos' }),
    );

    expect(
      screen.getByRole('dialog', { name: 'Tu carrito' }),
    ).toHaveTextContent('Audífonos inalámbricos');

    await user.click(screen.getByRole('button', { name: 'Pagar con tarjeta' }));

    expect(
      screen.getByRole('dialog', { name: 'Pagar con tarjeta' }),
    ).toHaveTextContent('2 productos');
  });
});

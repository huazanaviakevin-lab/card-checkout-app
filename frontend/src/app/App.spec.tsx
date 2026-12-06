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

  it('opens the checkout form from a product', async () => {
    renderWithStore(<App />);

    const [payButton] = await screen.findAllByRole('button', {
      name: 'Pagar con tarjeta',
    });
    await userEvent.click(payButton);

    expect(
      screen.getByRole('dialog', { name: 'Pagar con tarjeta' }),
    ).toHaveTextContent('Audífonos inalámbricos');
  });
});

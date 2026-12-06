import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PRODUCTS, renderWithStore } from '../../../test/render';
import { VALID_FORM } from '../../../test/checkout';
import { checkoutStarted, initialCheckoutState } from '../checkout.slice';
import { CheckoutModal } from './CheckoutModal';

const [headphones] = PRODUCTS;

const renderModal = (productId = headphones.id) => {
  const view = renderWithStore(<CheckoutModal />, {
    preloadedState: {
      products: { items: PRODUCTS, status: 'succeeded', error: null },
      checkout: { ...initialCheckoutState, step: 'form', productId },
    },
  });
  return { ...view, user: userEvent.setup() };
};

describe('CheckoutModal', () => {
  it('renders nothing while the user is in the catalog', () => {
    renderWithStore(<CheckoutModal />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders nothing when the product is unknown', () => {
    renderModal('missing');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows the product and updates the subtotal with the quantity', async () => {
    const { user, store } = renderModal();

    const dialog = screen.getByRole('dialog', { name: 'Pagar con tarjeta' });
    expect(dialog).toHaveTextContent('Audífonos inalámbricos');
    expect(dialog).toHaveTextContent(/Subtotal\s*\$\s*189\.900/);

    await user.click(screen.getByRole('button', { name: 'Aumentar cantidad' }));

    expect(store.getState().checkout.quantity).toBe(2);
    expect(dialog).toHaveTextContent(/Subtotal\s*\$\s*379\.800/);
  });

  it('goes back to the catalog when closed', async () => {
    const { user, store } = renderModal();

    await user.click(screen.getByRole('button', { name: 'Cerrar' }));

    expect(store.getState().checkout.step).toBe('catalog');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('moves to the summary step with a valid form', async () => {
    const { user, store } = renderModal();
    store.dispatch(checkoutStarted(headphones.id));

    await user.type(
      screen.getByLabelText('Número de la tarjeta'),
      VALID_FORM.cardNumber,
    );
    await user.type(
      screen.getByLabelText('Nombre del titular'),
      VALID_FORM.cardHolder,
    );
    await user.type(screen.getByLabelText('Vencimiento'), VALID_FORM.expiry);
    await user.type(screen.getByLabelText('CVC'), VALID_FORM.cvc);
    await user.type(
      screen.getByLabelText('Nombre completo'),
      VALID_FORM.fullName,
    );
    await user.type(screen.getByLabelText('Correo'), VALID_FORM.email);
    await user.type(screen.getByLabelText('Celular'), VALID_FORM.phone);
    await user.type(screen.getByLabelText('Dirección'), VALID_FORM.address);
    await user.type(screen.getByLabelText('Ciudad'), VALID_FORM.city);
    await user.type(
      screen.getByLabelText('Departamento'),
      VALID_FORM.department,
    );
    await user.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(store.getState().checkout).toMatchObject({
      step: 'summary',
      card: { lastFour: '4242' },
      delivery: { city: 'Bogotá' },
    });
  });
});

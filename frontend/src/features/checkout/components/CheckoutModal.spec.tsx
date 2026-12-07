import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { RootState } from '../../../app/store';
import { CARD, DELIVERY, VALID_FORM } from '../../../test/checkout';
import { PRODUCTS, renderWithStore } from '../../../test/render';
import { initialPaymentState } from '../../payment/payment.slice';
import { initialCheckoutState } from '../checkout.slice';
import { CheckoutModal } from './CheckoutModal';

const [headphones] = PRODUCTS;

const renderModal = (
  items: RootState['cart']['items'] = [
    { productId: headphones.id, quantity: 2 },
  ],
  checkout: Partial<RootState['checkout']> = {},
) => {
  const view = renderWithStore(<CheckoutModal />, {
    preloadedState: {
      products: { items: PRODUCTS, status: 'succeeded', error: null },
      cart: { items },
      checkout: { ...initialCheckoutState, step: 'form', ...checkout },
    },
  });
  return { ...view, user: userEvent.setup() };
};

describe('CheckoutModal', () => {
  it('renders nothing outside the form step', () => {
    renderWithStore(<CheckoutModal />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders nothing when the cart is empty', () => {
    renderModal([]);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows how many units are being bought and the subtotal', () => {
    renderModal();

    expect(
      screen.getByRole('dialog', { name: 'Pagar con tarjeta' }),
    ).toHaveTextContent(/2 productos\s*Subtotal\s*\$\s*379\.800/);
  });

  it('uses the singular for one unit and goes back to the cart', async () => {
    const { user, store } = renderModal([
      { productId: headphones.id, quantity: 1 },
    ]);

    expect(screen.getByText('1 producto')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Editar carrito' }));

    expect(store.getState().checkout.step).toBe('cart');
  });

  it('goes back to the catalog when closed', async () => {
    const { user, store } = renderModal();

    await user.click(screen.getByRole('button', { name: 'Cerrar' }));

    expect(store.getState().checkout.step).toBe('catalog');
  });

  it('fills in the saved delivery, holder and installments but not the card number', () => {
    renderModal(undefined, {
      delivery: DELIVERY,
      card: { ...CARD, installments: 6 },
    });

    expect(screen.getByLabelText('Ciudad')).toHaveValue('Bogotá');
    expect(screen.getByLabelText('Nombre del titular')).toHaveValue(
      'ANA GOMEZ',
    );
    expect(screen.getByLabelText('Cuotas')).toHaveValue('6');
    expect(screen.getByLabelText('Número de la tarjeta')).toHaveValue('');
    expect(screen.getByLabelText('CVC')).toHaveValue('');
  });

  it('moves to the summary step with a valid form', async () => {
    const { user, store } = renderModal();

    const fields: [string, string][] = [
      ['Número de la tarjeta', VALID_FORM.cardNumber],
      ['Nombre del titular', VALID_FORM.cardHolder],
      ['Vencimiento', VALID_FORM.expiry],
      ['CVC', VALID_FORM.cvc],
      ['Nombre completo', VALID_FORM.fullName],
      ['Correo', VALID_FORM.email],
      ['Celular', VALID_FORM.phone],
      ['Dirección', VALID_FORM.address],
      ['Ciudad', VALID_FORM.city],
      ['Departamento', VALID_FORM.department],
    ];
    for (const [label, value] of fields) {
      await user.type(screen.getByLabelText(label), value);
    }
    await user.click(screen.getByRole('button', { name: 'Continuar' }));

    await waitFor(() => expect(store.getState().checkout.step).toBe('summary'));
    expect(store.getState().payment.cardToken).toBe('tok_test_1');
    expect(store.getState().checkout).toMatchObject({
      step: 'summary',
      card: { lastFour: '4242' },
      delivery: { city: 'Bogotá' },
    });
  });

  it('shows the error when the card cannot be validated', () => {
    renderWithStore(<CheckoutModal />, {
      preloadedState: {
        products: { items: PRODUCTS, status: 'succeeded', error: null },
        cart: { items: [{ productId: headphones.id, quantity: 1 }] },
        checkout: { ...initialCheckoutState, step: 'form' },
        payment: {
          ...initialPaymentState,
          tokenizing: true,
          tokenError: 'No pudimos validar la tarjeta.',
        },
      },
    });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'No pudimos validar la tarjeta.',
    );
    expect(
      screen.getByRole('button', { name: 'Validando tarjeta…' }),
    ).toBeDisabled();
  });
});

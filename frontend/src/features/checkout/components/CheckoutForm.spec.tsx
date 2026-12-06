import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { VALID_FORM } from '../../../test/checkout';
import type { DeliveryInfo } from '../checkout.slice';
import { CheckoutForm } from './CheckoutForm';

const FIELDS: [string, keyof typeof VALID_FORM][] = [
  ['Número de la tarjeta', 'cardNumber'],
  ['Nombre del titular', 'cardHolder'],
  ['Vencimiento', 'expiry'],
  ['CVC', 'cvc'],
  ['Nombre completo', 'fullName'],
  ['Correo', 'email'],
  ['Celular', 'phone'],
  ['Dirección', 'address'],
  ['Ciudad', 'city'],
  ['Departamento', 'department'],
];

const renderForm = (initialDelivery: DeliveryInfo | null = null) => {
  const onSubmit = jest.fn();
  const user = userEvent.setup();
  render(
    <CheckoutForm initialDelivery={initialDelivery} onSubmit={onSubmit} />,
  );
  return { onSubmit, user };
};

const field = (label: string) => screen.getByLabelText(label);

describe('CheckoutForm', () => {
  it('formats the card data while typing and detects the brand', async () => {
    const { user } = renderForm();

    await user.type(field('Número de la tarjeta'), '5555555555554444');
    await user.type(field('Vencimiento'), '1228');
    await user.type(field('CVC'), '12345');
    await user.type(field('Nombre del titular'), 'ana gomez');

    expect(field('Número de la tarjeta')).toHaveValue('5555 5555 5555 4444');
    expect(field('Vencimiento')).toHaveValue('12/28');
    expect(field('CVC')).toHaveValue('123');
    expect(field('Nombre del titular')).toHaveValue('ANA GOMEZ');
    expect(screen.getAllByRole('img', { name: 'Mastercard' })).toHaveLength(2);
  });

  it('shows the error of a field once the user leaves it', async () => {
    const { user } = renderForm();

    await user.type(field('Correo'), 'ana@');
    expect(
      screen.queryByText('El correo no es válido'),
    ).not.toBeInTheDocument();

    await user.tab();
    expect(field('Correo')).toHaveAccessibleDescription(
      'El correo no es válido',
    );
  });

  it('does not submit an invalid form and focuses the first wrong field', async () => {
    const { user, onSubmit } = renderForm();

    await user.type(field('Número de la tarjeta'), '4242424242424242');
    await user.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(field('Nombre del titular')).toHaveFocus();
    expect(screen.getByText('Ingresa tu nombre completo')).toBeInTheDocument();
  });

  it('submits the delivery and only a summary of the card', async () => {
    const { user, onSubmit } = renderForm();

    for (const [label, key] of FIELDS) {
      await user.type(field(label), VALID_FORM[key]);
    }
    await user.selectOptions(field('Cuotas'), '6');
    await user.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(onSubmit).toHaveBeenCalledWith({
      delivery: {
        fullName: 'Ana María Gómez',
        email: 'ana@example.com',
        phone: '3001234567',
        address: 'Calle 26 # 68-35',
        city: 'Bogotá',
        department: 'Cundinamarca',
      },
      card: {
        brand: 'VISA',
        lastFour: '4242',
        holder: 'ANA GOMEZ',
        installments: 6,
      },
    });
  });

  it('fills the delivery fields with the previous data', () => {
    renderForm({
      fullName: 'Ana María Gómez',
      email: 'ana@example.com',
      phone: '3001234567',
      address: 'Calle 26 # 68-35',
      city: 'Bogotá',
      department: 'Cundinamarca',
    });

    expect(field('Ciudad')).toHaveValue('Bogotá');
    expect(field('Número de la tarjeta')).toHaveValue('');
  });
});

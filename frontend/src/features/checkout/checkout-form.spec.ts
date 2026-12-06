import {
  EMPTY_CHECKOUT_FORM,
  normalizePhone,
  toCheckoutDetails,
  validateCheckoutForm,
  type CheckoutFormValues,
} from './checkout-form';
import { VALID_FORM } from '../../test/checkout';

const NOW = new Date(2026, 11, 6);

describe('validateCheckoutForm', () => {
  it('accepts a complete form', () => {
    expect(validateCheckoutForm(VALID_FORM, NOW)).toEqual({});
  });

  it('asks for every field of an empty form', () => {
    const errors = validateCheckoutForm(
      { ...EMPTY_CHECKOUT_FORM, installments: '' },
      NOW,
    );

    expect(errors).toEqual({
      cardNumber: 'Ingresa el número de la tarjeta',
      cardHolder: 'Ingresa el nombre del titular',
      expiry: 'Ingresa la fecha de vencimiento',
      cvc: 'El CVC tiene 3 dígitos',
      installments: 'Elige el número de cuotas',
      fullName: 'Ingresa tu nombre completo',
      email: 'Ingresa tu correo',
      phone: 'Ingresa tu celular',
      address: 'Ingresa la dirección',
      city: 'Ingresa la ciudad',
      department: 'Ingresa el departamento',
    });
  });

  it.each<[Partial<CheckoutFormValues>, Partial<CheckoutFormValues>]>([
    [
      { cardNumber: '3782 8224 6310 005' },
      { cardNumber: 'Solo aceptamos VISA o Mastercard' },
    ],
    [
      { cardNumber: '4242 4242 4242 4241' },
      { cardNumber: 'El número de la tarjeta no es válido' },
    ],
    [
      { cardNumber: '4242 4242' },
      { cardNumber: 'El número de la tarjeta no es válido' },
    ],
    [
      { expiry: '11/26' },
      { expiry: 'La fecha no es válida o la tarjeta está vencida' },
    ],
    [{ cardHolder: 'Ana' }, { cardHolder: 'Debe tener al menos 5 caracteres' }],
    [
      { address: 'x'.repeat(201) },
      { address: 'Debe tener máximo 200 caracteres' },
    ],
    [{ email: 'ana@' }, { email: 'El correo no es válido' }],
    [
      { phone: '601 123 4567' },
      { phone: 'Ingresa un celular colombiano de 10 dígitos (3XX XXX XXXX)' },
    ],
    [{ installments: '5' }, { installments: 'Elige el número de cuotas' }],
  ])('rejects %j', (overrides, expected) => {
    expect(validateCheckoutForm({ ...VALID_FORM, ...overrides }, NOW)).toEqual(
      expected,
    );
  });

  it('uses the current date by default', () => {
    expect(
      validateCheckoutForm({ ...VALID_FORM, expiry: '01/20' }),
    ).toHaveProperty('expiry');
  });
});

describe('normalizePhone', () => {
  it('removes spaces, dashes and the +57 prefix', () => {
    expect(normalizePhone('+57 300-123 4567')).toBe('3001234567');
  });
});

describe('toCheckoutDetails', () => {
  it('keeps the delivery and only a summary of the card', () => {
    const details = toCheckoutDetails({
      ...VALID_FORM,
      email: ' Ana@Example.com ',
      phone: '+57 300 123 4567',
      installments: '3',
    });

    expect(details).toEqual({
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
        installments: 3,
      },
    });
    expect(JSON.stringify(details)).not.toContain('4242 4242');
    expect(JSON.stringify(details)).not.toContain('123"');
  });

  it('reads the Mastercard brand', () => {
    expect(
      toCheckoutDetails({ ...VALID_FORM, cardNumber: '5555 5555 5555 4444' })
        .card.brand,
    ).toBe('MASTERCARD');
  });
});

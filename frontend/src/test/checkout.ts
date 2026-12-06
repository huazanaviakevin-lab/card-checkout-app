import type { CheckoutFormValues } from '../features/checkout/checkout-form';

export const VALID_FORM: CheckoutFormValues = {
  cardNumber: '4242 4242 4242 4242',
  cardHolder: 'ANA GOMEZ',
  expiry: '12/28',
  cvc: '123',
  installments: '1',
  fullName: 'Ana María Gómez',
  email: 'ana@example.com',
  phone: '300 123 4567',
  address: 'Calle 26 # 68-35',
  city: 'Bogotá',
  department: 'Cundinamarca',
};

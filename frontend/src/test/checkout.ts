import type { CheckoutFormValues } from '../features/checkout/checkout-form';
import type {
  CardSummary,
  DeliveryInfo,
} from '../features/checkout/checkout.slice';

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

export const DELIVERY: DeliveryInfo = {
  fullName: 'Ana María Gómez',
  email: 'ana@example.com',
  phone: '3001234567',
  address: 'Calle 26 # 68-35',
  city: 'Bogotá',
  department: 'Cundinamarca',
};

export const CARD: CardSummary = {
  brand: 'VISA',
  lastFour: '4242',
  holder: 'ANA GOMEZ',
  installments: 1,
};

import {
  CARD_NUMBER_LENGTH,
  CVC_LENGTH,
  detectCardBrand,
  isExpiryValid,
  lastFourDigits,
  onlyDigits,
  passesLuhn,
} from './card';
import type { CardSummary, DeliveryInfo } from './checkout.slice';

export interface CheckoutFormValues {
  cardNumber: string;
  cardHolder: string;
  expiry: string;
  cvc: string;
  installments: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  department: string;
}

export type CheckoutField = keyof CheckoutFormValues;
export type CheckoutFormErrors = Partial<Record<CheckoutField, string>>;

export const INSTALLMENT_OPTIONS = [1, 2, 3, 6, 12, 24, 36];

export const EMPTY_CHECKOUT_FORM: CheckoutFormValues = {
  cardNumber: '',
  cardHolder: '',
  expiry: '',
  cvc: '',
  installments: '1',
  fullName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  department: '',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^3\d{9}$/;

/** Same rules as the API: spaces, dashes and the +57 prefix are allowed. */
export const normalizePhone = (phone: string): string =>
  phone.replace(/[\s\-()]/g, '').replace(/^\+?57(?=3\d{9}$)/, '');

const lengthError = (
  value: string,
  min: number,
  max: number,
  label: string,
): string | undefined => {
  const length = value.trim().length;
  if (length === 0) return `Ingresa ${label}`;
  if (length < min) return `Debe tener al menos ${min} caracteres`;
  if (length > max) return `Debe tener máximo ${max} caracteres`;
  return undefined;
};

const cardNumberError = (cardNumber: string): string | undefined => {
  const digits = onlyDigits(cardNumber);
  if (digits.length === 0) return 'Ingresa el número de la tarjeta';
  if (!detectCardBrand(digits)) return 'Solo aceptamos VISA o Mastercard';
  if (digits.length !== CARD_NUMBER_LENGTH || !passesLuhn(digits)) {
    return 'El número de la tarjeta no es válido';
  }
  return undefined;
};

export const validateCheckoutForm = (
  values: CheckoutFormValues,
  now: Date = new Date(),
): CheckoutFormErrors => {
  const errors: CheckoutFormErrors = {
    cardNumber: cardNumberError(values.cardNumber),
    cardHolder: lengthError(values.cardHolder, 5, 60, 'el nombre del titular'),
    expiry: !values.expiry
      ? 'Ingresa la fecha de vencimiento'
      : !isExpiryValid(values.expiry, now)
        ? 'La fecha no es válida o la tarjeta está vencida'
        : undefined,
    cvc: new RegExp(`^\\d{${CVC_LENGTH}}$`).test(values.cvc)
      ? undefined
      : `El CVC tiene ${CVC_LENGTH} dígitos`,
    installments: INSTALLMENT_OPTIONS.includes(Number(values.installments))
      ? undefined
      : 'Elige el número de cuotas',
    fullName: lengthError(values.fullName, 3, 120, 'tu nombre completo'),
    email: !values.email.trim()
      ? 'Ingresa tu correo'
      : EMAIL_PATTERN.test(values.email.trim())
        ? undefined
        : 'El correo no es válido',
    phone: !values.phone.trim()
      ? 'Ingresa tu celular'
      : PHONE_PATTERN.test(normalizePhone(values.phone))
        ? undefined
        : 'Ingresa un celular colombiano de 10 dígitos (3XX XXX XXXX)',
    address: lengthError(values.address, 5, 200, 'la dirección'),
    city: lengthError(values.city, 2, 80, 'la ciudad'),
    department: lengthError(values.department, 2, 80, 'el departamento'),
  };

  return Object.fromEntries(
    Object.entries(errors).filter(([, message]) => message !== undefined),
  ) as CheckoutFormErrors;
};

/** Builds what the store keeps from a valid form: never the full card number or the CVC. */
export const toCheckoutDetails = (
  values: CheckoutFormValues,
): { delivery: DeliveryInfo; card: CardSummary } => ({
  delivery: {
    fullName: values.fullName.trim(),
    email: values.email.trim().toLowerCase(),
    phone: normalizePhone(values.phone),
    address: values.address.trim(),
    city: values.city.trim(),
    department: values.department.trim(),
  },
  card: {
    brand: detectCardBrand(values.cardNumber) ?? 'VISA',
    lastFour: lastFourDigits(values.cardNumber),
    holder: values.cardHolder.trim(),
    installments: Number(values.installments),
  },
});

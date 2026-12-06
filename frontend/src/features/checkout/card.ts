export type CardBrand = 'VISA' | 'MASTERCARD';

export const CARD_NUMBER_LENGTH = 16;
export const CVC_LENGTH = 3;

const MASTERCARD_PATTERN =
  /^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/;

export const onlyDigits = (value: string): string => value.replace(/\D/g, '');

export const detectCardBrand = (cardNumber: string): CardBrand | null => {
  const digits = onlyDigits(cardNumber);
  if (digits.startsWith('4')) return 'VISA';
  if (MASTERCARD_PATTERN.test(digits)) return 'MASTERCARD';
  return null;
};

export const passesLuhn = (cardNumber: string): boolean => {
  const digits = onlyDigits(cardNumber);
  if (digits.length === 0) return false;
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let digit = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
};

export const formatCardNumber = (value: string): string =>
  onlyDigits(value)
    .slice(0, CARD_NUMBER_LENGTH)
    .replace(/(\d{4})(?=\d)/g, '$1 ');

export const formatExpiry = (value: string): string => {
  const digits = onlyDigits(value).slice(0, 4);
  return digits.length > 2
    ? `${digits.slice(0, 2)}/${digits.slice(2)}`
    : digits;
};

/** True when MM/AA is a real month that has not ended yet. */
export const isExpiryValid = (expiry: string, now: Date): boolean => {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(expiry);
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  const firstDayAfterExpiry = new Date(year, month, 1);
  return firstDayAfterExpiry > now;
};

export const lastFourDigits = (cardNumber: string): string =>
  onlyDigits(cardNumber).slice(-4);

export interface CardData {
  number: string;
  cvc: string;
  expMonth: string;
  expYear: string;
  holder: string;
}

export const toCardData = (values: {
  cardNumber: string;
  cvc: string;
  expiry: string;
  cardHolder: string;
}): CardData => {
  const [expMonth = '', expYear = ''] = values.expiry.split('/');
  return {
    number: onlyDigits(values.cardNumber),
    cvc: values.cvc,
    expMonth,
    expYear,
    holder: values.cardHolder.trim(),
  };
};

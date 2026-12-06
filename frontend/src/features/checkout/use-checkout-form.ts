import { useMemo, useState } from 'react';
import { formatCardNumber, formatExpiry, onlyDigits, CVC_LENGTH } from './card';
import {
  validateCheckoutForm,
  type CheckoutField,
  type CheckoutFormErrors,
  type CheckoutFormValues,
} from './checkout-form';

const FORMATTERS: Partial<Record<CheckoutField, (value: string) => string>> = {
  cardNumber: formatCardNumber,
  expiry: formatExpiry,
  cvc: (value) => onlyDigits(value).slice(0, CVC_LENGTH),
  cardHolder: (value) => value.toUpperCase(),
};

/** Form state: errors show up once a field is left or the form is submitted. */
export function useCheckoutForm(initialValues: CheckoutFormValues) {
  const [values, setValues] = useState(initialValues);
  const [touched, setTouched] = useState<Set<CheckoutField>>(new Set());
  const [submitted, setSubmitted] = useState(false);

  const errors = useMemo(() => validateCheckoutForm(values), [values]);

  const visibleErrors: CheckoutFormErrors = submitted
    ? errors
    : Object.fromEntries(
        Object.entries(errors).filter(([field]) =>
          touched.has(field as CheckoutField),
        ),
      );

  const setField = (field: CheckoutField, value: string) => {
    const format = FORMATTERS[field];
    setValues((current) => ({
      ...current,
      [field]: format ? format(value) : value,
    }));
  };

  const touchField = (field: CheckoutField) => {
    setTouched((current) => new Set(current).add(field));
  };

  /** Returns the first field with an error, or null when the form is valid. */
  const submit = (): CheckoutField | null => {
    setSubmitted(true);
    const [firstInvalid] = Object.keys(errors) as CheckoutField[];
    return firstInvalid ?? null;
  };

  return { values, errors: visibleErrors, setField, touchField, submit };
}

import type { FormEvent } from 'react';
import { Button } from '../../../shared/ui/Button/Button';
import { CardIcon, LockIcon } from '../../../shared/ui/icons/icons';
import { SelectField } from '../../../shared/ui/SelectField/SelectField';
import { TextField } from '../../../shared/ui/TextField/TextField';
import { Alert } from '../../../shared/ui/Alert/Alert';
import {
  detectCardBrand,
  toCardData,
  type CardBrand,
  type CardData,
} from '../card';
import {
  EMPTY_CHECKOUT_FORM,
  INSTALLMENT_OPTIONS,
  toCheckoutDetails,
  type CheckoutField,
} from '../checkout-form';
import type { CardSummary, DeliveryInfo } from '../checkout.slice';
import { useCheckoutForm } from '../use-checkout-form';
import { CardBrandLogo } from './CardBrandLogo';
import './CheckoutForm.css';

const ACCEPTED_BRANDS: CardBrand[] = ['VISA', 'MASTERCARD'];

const INSTALLMENTS = INSTALLMENT_OPTIONS.map((count) => ({
  value: String(count),
  label: count === 1 ? '1 cuota' : `${count} cuotas`,
}));

interface CheckoutFormProps {
  initialDelivery: DeliveryInfo | null;
  /** Only the holder and the installments come back; the number is re-typed. */
  initialCard?: CardSummary | null;
  /** True while the card is being tokenized. */
  submitting?: boolean;
  submitError?: string | null;
  onSubmit: (
    details: { delivery: DeliveryInfo; card: CardSummary },
    card: CardData,
  ) => void;
}

export function CheckoutForm({
  initialDelivery,
  initialCard = null,
  submitting = false,
  submitError = null,
  onSubmit,
}: CheckoutFormProps) {
  const { values, errors, setField, touchField, submit } = useCheckoutForm({
    ...EMPTY_CHECKOUT_FORM,
    ...initialDelivery,
    ...(initialCard && {
      cardHolder: initialCard.holder,
      installments: String(initialCard.installments),
    }),
  });
  const brand = detectCardBrand(values.cardNumber);

  const fieldProps = (field: CheckoutField) => ({
    name: field,
    value: values[field],
    error: errors[field],
    onChange: (event: { target: { value: string } }) =>
      setField(field, event.target.value),
    onBlur: () => touchField(field),
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const firstInvalid = submit();
    if (firstInvalid) {
      const element = event.currentTarget.elements.namedItem(firstInvalid);
      (element as HTMLElement | null)?.focus();
      return;
    }
    if (submitting) return;
    onSubmit(toCheckoutDetails(values), toCardData(values));
  };

  return (
    <form className="checkout-form" noValidate onSubmit={handleSubmit}>
      <fieldset className="checkout-form__section">
        <legend className="checkout-form__legend">
          <span>Datos de la tarjeta</span>
          <span className="checkout-form__brands">
            {ACCEPTED_BRANDS.map((accepted) => (
              <CardBrandLogo
                key={accepted}
                brand={accepted}
                muted={brand !== null && brand !== accepted}
              />
            ))}
          </span>
        </legend>

        <div className="checkout-form__grid">
          <TextField
            {...fieldProps('cardNumber')}
            className="checkout-form__full"
            label="Número de la tarjeta"
            placeholder="0000 0000 0000 0000"
            inputMode="numeric"
            autoComplete="cc-number"
            adornment={
              brand ? (
                <CardBrandLogo brand={brand} />
              ) : (
                <CardIcon className="checkout-form__card-icon" />
              )
            }
          />
          <TextField
            {...fieldProps('cardHolder')}
            className="checkout-form__full"
            label="Nombre del titular"
            placeholder="Como aparece en la tarjeta"
            autoComplete="cc-name"
          />
          <TextField
            {...fieldProps('expiry')}
            label="Vencimiento"
            placeholder="MM/AA"
            inputMode="numeric"
            autoComplete="cc-exp"
          />
          <TextField
            {...fieldProps('cvc')}
            label="CVC"
            placeholder="123"
            inputMode="numeric"
            autoComplete="cc-csc"
          />
          <SelectField
            {...fieldProps('installments')}
            className="checkout-form__full"
            label="Cuotas"
            options={INSTALLMENTS}
          />
        </div>
      </fieldset>

      <fieldset className="checkout-form__section">
        <legend className="checkout-form__legend">Datos de entrega</legend>

        <div className="checkout-form__grid">
          <TextField
            {...fieldProps('fullName')}
            className="checkout-form__full"
            label="Nombre completo"
            autoComplete="name"
          />
          <TextField
            {...fieldProps('email')}
            label="Correo"
            type="email"
            inputMode="email"
            autoComplete="email"
          />
          <TextField
            {...fieldProps('phone')}
            label="Celular"
            type="tel"
            inputMode="tel"
            placeholder="300 123 4567"
            autoComplete="tel-national"
          />
          <TextField
            {...fieldProps('address')}
            className="checkout-form__full"
            label="Dirección"
            placeholder="Calle 26 # 68-35, Apto 501"
            autoComplete="street-address"
          />
          <TextField
            {...fieldProps('city')}
            label="Ciudad"
            autoComplete="address-level2"
          />
          <TextField
            {...fieldProps('department')}
            label="Departamento"
            autoComplete="address-level1"
          />
        </div>
      </fieldset>

      <p className="checkout-form__secure">
        <LockIcon size={16} />
        No guardamos el número de tu tarjeta ni el CVC.
      </p>

      {submitError && <Alert tone="error" title={submitError} />}

      <Button type="submit" size="lg" fullWidth disabled={submitting}>
        {submitting ? 'Validando tarjeta…' : 'Continuar'}
      </Button>
    </form>
  );
}

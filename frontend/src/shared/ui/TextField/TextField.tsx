import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import '../field.css';

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  adornment?: ReactNode;
}

export function TextField({
  label,
  error,
  hint,
  adornment,
  className,
  ...inputProps
}: TextFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error ?? hint;

  return (
    <div
      className={['field', error && 'field--invalid', className]
        .filter(Boolean)
        .join(' ')}
    >
      <label className="field__label" htmlFor={id}>
        {label}
      </label>
      <div className="field__control">
        <input
          id={id}
          className="field__input"
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          {...inputProps}
        />
        {adornment && <span className="field__adornment">{adornment}</span>}
      </div>
      {message && (
        <p className="field__message" id={messageId}>
          {message}
        </p>
      )}
    </div>
  );
}

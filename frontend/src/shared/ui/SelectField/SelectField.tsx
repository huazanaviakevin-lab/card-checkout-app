import { useId, type SelectHTMLAttributes } from 'react';
import '../field.css';

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: { value: string; label: string }[];
  error?: string;
}

export function SelectField({
  label,
  options,
  error,
  className,
  ...selectProps
}: SelectFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;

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
        <select
          id={id}
          className="field__input field__input--select"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? messageId : undefined}
          {...selectProps}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      {error && (
        <p className="field__message" id={messageId}>
          {error}
        </p>
      )}
    </div>
  );
}

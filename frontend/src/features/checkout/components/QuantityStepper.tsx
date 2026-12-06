import { MinusIcon, PlusIcon } from '../../../shared/ui/icons/icons';
import './QuantityStepper.css';

interface QuantityStepperProps {
  value: number;
  max: number;
  onChange: (value: number) => void;
}

export function QuantityStepper({
  value,
  max,
  onChange,
}: QuantityStepperProps) {
  return (
    <div className="quantity" role="group" aria-label="Cantidad">
      <button
        type="button"
        className="quantity__button"
        aria-label="Disminuir cantidad"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
      >
        <MinusIcon size={16} />
      </button>
      <output className="quantity__value" aria-live="polite">
        {value}
      </output>
      <button
        type="button"
        className="quantity__button"
        aria-label="Aumentar cantidad"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        <PlusIcon size={16} />
      </button>
    </div>
  );
}

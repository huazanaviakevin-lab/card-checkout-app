import type { ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { Button } from '../../../shared/ui/Button/Button';
import {
  AlertIcon,
  CheckCircleIcon,
  ClockIcon,
} from '../../../shared/ui/icons/icons';
import { Modal } from '../../../shared/ui/Modal/Modal';
import { formatCOP } from '../../../shared/utils/currency';
import { selectCheckoutStep } from '../../checkout/checkout.selectors';
import { checkoutClosed, checkoutStarted } from '../../checkout/checkout.slice';
import type { TransactionStatus } from '../payment.api';
import { selectPayment } from '../payment.selectors';
import { refreshPayment } from '../payment.thunks';
import './PaymentResult.css';

type Tone = 'success' | 'danger' | 'warning';

interface Outcome {
  tone: Tone;
  title: string;
  message: string;
  canRetry: boolean;
}

const OUTCOMES: Record<TransactionStatus, Outcome> = {
  APPROVED: {
    tone: 'success',
    title: '¡Pago aprobado!',
    message: 'Recibimos tu pago. Pronto enviaremos tu pedido.',
    canRetry: false,
  },
  DECLINED: {
    tone: 'danger',
    title: 'Pago rechazado',
    message: 'Tu banco no aprobó el pago. Puedes intentarlo con otra tarjeta.',
    canRetry: true,
  },
  VOIDED: {
    tone: 'danger',
    title: 'Pago anulado',
    message: 'El pago fue anulado y no se hizo ningún cobro.',
    canRetry: true,
  },
  ERROR: {
    tone: 'danger',
    title: 'No pudimos procesar el pago',
    message:
      'Hubo un problema con el proveedor de pagos. No se hizo ningún cobro.',
    canRetry: true,
  },
  PENDING: {
    tone: 'warning',
    title: 'Tu pago sigue en proceso',
    message: 'El banco aún no confirma el pago. Puedes consultarlo de nuevo.',
    canRetry: false,
  },
};

const ICONS: Record<Tone, ReactNode> = {
  success: <CheckCircleIcon size={56} />,
  danger: <AlertIcon size={56} />,
  warning: <ClockIcon size={56} />,
};

export function PaymentResult() {
  const dispatch = useAppDispatch();
  const step = useAppSelector(selectCheckoutStep);
  const { status, transaction, error } = useAppSelector(selectPayment);

  if (step !== 'result' || status === 'idle') return null;

  const close = () => dispatch(checkoutClosed());

  if (status === 'processing') {
    return (
      <Modal title="Procesando tu pago" dismissible={false} onClose={close}>
        <div className="payment-result" role="status">
          <span className="payment-result__spinner" aria-hidden="true" />
          <p className="payment-result__title">Estamos procesando tu pago…</p>
          <p className="payment-result__message">
            No cierres ni recargues esta ventana.
          </p>
        </div>
      </Modal>
    );
  }

  const outcome: Outcome =
    status === 'failed' || !transaction
      ? {
          tone: 'danger',
          title: 'No pudimos completar el pago',
          message: error ?? '',
          canRetry: true,
        }
      : OUTCOMES[transaction.status];

  return (
    <Modal title="Resultado del pago" onClose={close}>
      <div
        className={`payment-result payment-result--${outcome.tone}`}
        role={outcome.tone === 'success' ? 'status' : 'alert'}
      >
        <span className="payment-result__icon">{ICONS[outcome.tone]}</span>
        <p className="payment-result__title">{outcome.title}</p>
        <p className="payment-result__message">{outcome.message}</p>
      </div>

      {transaction && (
        <dl className="payment-result__details">
          <div>
            <dt>Referencia</dt>
            <dd>{transaction.reference}</dd>
          </div>
          <div>
            <dt>Total</dt>
            <dd>{formatCOP(transaction.total)}</dd>
          </div>
        </dl>
      )}

      <div className="payment-result__actions">
        {transaction?.status === 'PENDING' && (
          <Button
            size="lg"
            fullWidth
            onClick={() => void dispatch(refreshPayment())}
          >
            Consultar de nuevo
          </Button>
        )}
        {outcome.canRetry && (
          <Button
            size="lg"
            fullWidth
            onClick={() => dispatch(checkoutStarted())}
          >
            Intentar con otra tarjeta
          </Button>
        )}
        <Button
          variant={outcome.tone === 'success' ? 'primary' : 'secondary'}
          size="lg"
          fullWidth
          onClick={close}
        >
          Volver a la tienda
        </Button>
      </div>
    </Modal>
  );
}

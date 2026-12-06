import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { RootState } from '../../../app/store';
import { transactionWith } from '../../../test/payment';
import { renderWithStore } from '../../../test/render';
import { initialCheckoutState } from '../../checkout/checkout.slice';
import { initialPaymentState, type PaymentState } from '../payment.slice';
import { PaymentResult } from './PaymentResult';

const renderResult = (
  payment: Partial<PaymentState>,
  step: RootState['checkout']['step'] = 'result',
) => {
  const view = renderWithStore(<PaymentResult />, {
    preloadedState: {
      checkout: { ...initialCheckoutState, step },
      payment: { ...initialPaymentState, ...payment },
    },
  });
  return { ...view, user: userEvent.setup() };
};

describe('PaymentResult', () => {
  it('renders nothing outside the result step', () => {
    renderResult({ status: 'finished' }, 'summary');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders nothing before a payment starts', () => {
    renderResult({ status: 'idle' });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows a spinner that cannot be closed while processing', async () => {
    const { user, store } = renderResult({ status: 'processing' });

    expect(screen.getByRole('status')).toHaveTextContent(
      'Estamos procesando tu pago…',
    );
    expect(
      screen.queryByRole('button', { name: 'Cerrar' }),
    ).not.toBeInTheDocument();

    await user.keyboard('{Escape}');

    expect(store.getState().checkout.step).toBe('result');
  });

  it('shows an approved payment with its reference and total', async () => {
    const { user, store } = renderResult({
      status: 'finished',
      transaction: transactionWith('APPROVED'),
    });

    expect(screen.getByRole('status')).toHaveTextContent('¡Pago aprobado!');
    expect(screen.getByRole('dialog')).toHaveTextContent(
      /Referencia\s*tx-1\s*Total\s*\$\s*202\.900/,
    );
    expect(
      screen.queryByRole('button', { name: 'Intentar con otra tarjeta' }),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Volver a la tienda' }),
    );

    expect(store.getState().checkout.step).toBe('catalog');
    expect(store.getState().payment).toEqual(initialPaymentState);
  });

  it.each([
    ['DECLINED', 'Pago rechazado'],
    ['VOIDED', 'Pago anulado'],
    ['ERROR', 'No pudimos procesar el pago'],
  ] as const)('lets the buyer retry a %s payment', async (status, title) => {
    const { user, store } = renderResult({
      status: 'finished',
      transaction: transactionWith(status),
    });

    expect(screen.getByRole('alert')).toHaveTextContent(title);

    await user.click(
      screen.getByRole('button', { name: 'Intentar con otra tarjeta' }),
    );

    expect(store.getState().checkout.step).toBe('form');
  });

  it('shows why the payment could not be created', () => {
    renderResult({ status: 'failed', error: 'Sin stock suficiente.' });

    expect(screen.getByRole('alert')).toHaveTextContent(
      /No pudimos completar el pago.*Sin stock suficiente\./,
    );
  });

  it('checks a pending payment again', async () => {
    const { user, store, extra } = renderResult({
      status: 'finished',
      transaction: transactionWith('PENDING'),
    });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Tu pago sigue en proceso',
    );

    await user.click(
      screen.getByRole('button', { name: 'Consultar de nuevo' }),
    );

    expect(extra.paymentApi.getTransaction).toHaveBeenCalledWith('tx-1');
    expect(store.getState().payment.transaction?.status).toBe('APPROVED');
  });
});

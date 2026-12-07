import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { RootState } from '../../../app/store';
import type { ThunkExtra } from '../../../app/thunk-extra';
import { CARD, DELIVERY } from '../../../test/checkout';
import { ACCEPTANCE } from '../../../test/payment';
import {
  initialPaymentState,
  type PaymentState,
} from '../../payment/payment.slice';
import { fakeExtra, PRODUCTS, renderWithStore } from '../../../test/render';
import { initialCheckoutState } from '../checkout.slice';
import { CheckoutSummary } from './CheckoutSummary';

const [headphones] = PRODUCTS;
const speaker = {
  ...headphones,
  id: 'speaker',
  name: 'Parlante',
  price: 129900,
};

const renderSummary = (
  checkout: Partial<RootState['checkout']> = {},
  extra: ThunkExtra = fakeExtra(),
  payment: Partial<PaymentState> = {
    cardToken: 'tok_test_1',
    acceptance: ACCEPTANCE,
  },
) => {
  const view = renderWithStore(<CheckoutSummary />, {
    extra,
    preloadedState: {
      products: {
        items: [...PRODUCTS, speaker],
        status: 'succeeded',
        error: null,
      },
      cart: {
        items: [
          { productId: headphones.id, quantity: 2 },
          { productId: speaker.id, quantity: 1 },
        ],
      },
      checkout: {
        ...initialCheckoutState,
        step: 'summary',
        delivery: DELIVERY,
        card: CARD,
        ...checkout,
      },
      payment: { ...initialPaymentState, ...payment },
    },
  });
  return { ...view, user: userEvent.setup() };
};

describe('CheckoutSummary', () => {
  it('renders nothing outside the summary step', () => {
    renderSummary({ step: 'form' });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders nothing without the card data', () => {
    renderSummary({ card: null });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('lists every product with its quantity and line total', () => {
    renderSummary();

    const items = within(
      screen.getByRole('region', { name: 'Productos' }),
    ).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent(
      /Audífonos inalámbricos\s*2 × \$\s*189\.900\s*\$\s*379\.800/,
    );
    expect(items[1]).toHaveTextContent(/Parlante\s*1 × \$\s*129\.900/);
  });

  it('shows only the masked card and the delivery address', () => {
    renderSummary({ card: { ...CARD, installments: 3 } });

    const card = screen.getByRole('region', { name: 'Tarjeta' });
    expect(within(card).getByRole('img', { name: 'VISA' })).toBeInTheDocument();
    expect(card).toHaveTextContent('Terminada en •••• 4242');
    expect(card).toHaveTextContent('ANA GOMEZ · 3 cuotas');
    expect(screen.getByRole('region', { name: 'Entrega' })).toHaveTextContent(
      /Ana María Gómez.*Calle 26 # 68-35.*Bogotá, Cundinamarca.*300 123 4567 · ana@example\.com/,
    );
  });

  it('loads the fees and shows the breakdown and the total', async () => {
    const { extra } = renderSummary();

    expect(screen.getByRole('status')).toHaveTextContent(
      'Calculando el total…',
    );
    expect(screen.getByRole('button', { name: 'Pagar' })).toBeDisabled();

    const button = await screen.findByRole('button', {
      name: /Pagar \$\s*522\.700/,
    });
    expect(button).toBeDisabled();
    expect(extra.checkoutApi.getFees).toHaveBeenCalledTimes(1);

    const region = screen.getByRole('region', { name: 'Total a pagar' });
    expect(region).toHaveTextContent(/Productos\s*\$\s*509\.700/);
    expect(region).toHaveTextContent(/Tarifa base\s*\$\s*3\.000/);
    expect(region).toHaveTextContent(/Envío\s*\$\s*10\.000/);
    expect(region).toHaveTextContent(/Total\s*\$\s*522\.700/);
  });

  it('uses the singular for one installment', () => {
    renderSummary();

    expect(screen.getByRole('region', { name: 'Tarjeta' })).toHaveTextContent(
      '1 cuota',
    );
  });

  it('shows an error and retries loading the fees', async () => {
    const getFees = jest
      .fn()
      .mockRejectedValueOnce(new Error('Sin conexión'))
      .mockResolvedValue({ baseFee: 3000, deliveryFee: 10000 });
    const { user } = renderSummary({}, fakeExtra({ checkoutApi: { getFees } }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /No pudimos calcular el total.*Sin conexión/,
    );

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(
      await screen.findByRole('button', { name: /Pagar \$\s*522\.700/ }),
    ).toBeInTheDocument();
  });

  it('asks to accept the terms and the data policy before paying', async () => {
    const { user, store, extra } = renderSummary();
    const pay = await screen.findByRole('button', {
      name: /Pagar \$\s*522\.700/,
    });

    expect(
      screen.getByRole('link', { name: 'términos y condiciones' }),
    ).toHaveAttribute('href', ACCEPTANCE.termsUrl);
    expect(
      screen.getByRole('link', { name: 'tratamiento de mis datos personales' }),
    ).toHaveAttribute('href', ACCEPTANCE.personalDataPolicyUrl);

    await user.click(screen.getByRole('checkbox', { name: /términos/ }));
    expect(pay).toBeDisabled();

    await user.click(
      screen.getByRole('checkbox', { name: /datos personales/ }),
    );
    expect(pay).toBeEnabled();

    await user.click(pay);

    expect(extra.paymentApi.createTransaction).toHaveBeenCalled();
    expect(store.getState().checkout.step).toBe('result');
  });

  it('cannot pay without a card token', async () => {
    renderSummary({}, fakeExtra(), { cardToken: null, acceptance: null });

    expect(
      await screen.findByRole('button', { name: /Pagar \$\s*522\.700/ }),
    ).toBeDisabled();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });

  it('goes back to the form to edit the data', async () => {
    const { user, store } = renderSummary();

    await user.click(screen.getByRole('button', { name: 'Editar datos' }));

    expect(store.getState().checkout.step).toBe('form');
  });

  it('closes and forgets the card', async () => {
    const { user, store } = renderSummary();

    await user.click(screen.getByRole('button', { name: 'Cerrar' }));

    expect(store.getState().checkout).toMatchObject({
      step: 'catalog',
      card: null,
    });
  });
});

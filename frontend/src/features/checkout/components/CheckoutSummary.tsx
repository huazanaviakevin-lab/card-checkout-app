import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { Alert } from '../../../shared/ui/Alert/Alert';
import { Button } from '../../../shared/ui/Button/Button';
import { LockIcon, TruckIcon } from '../../../shared/ui/icons/icons';
import { Modal } from '../../../shared/ui/Modal/Modal';
import { Skeleton } from '../../../shared/ui/Skeleton/Skeleton';
import { VisuallyHidden } from '../../../shared/ui/VisuallyHidden/VisuallyHidden';
import { formatCOP } from '../../../shared/utils/currency';
import { selectCartLines } from '../../cart/cart.selectors';
import { selectPayment } from '../../payment/payment.selectors';
import { payOrder } from '../../payment/payment.thunks';
import { productImageUrl } from '../../products/product-image';
import { selectCheckout, selectCheckoutTotals } from '../checkout.selectors';
import {
  checkoutClosed,
  checkoutStarted,
  fetchCheckoutFees,
} from '../checkout.slice';
import { CardBrandLogo } from './CardBrandLogo';
import './CheckoutSummary.css';

const installmentsLabel = (count: number): string =>
  count === 1 ? '1 cuota' : `${count} cuotas`;

const formatPhone = (phone: string): string =>
  phone.replace(/^(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3');

export function CheckoutSummary() {
  const dispatch = useAppDispatch();
  const { step, card, delivery, feesStatus, feesError } =
    useAppSelector(selectCheckout);
  const lines = useAppSelector(selectCartLines);
  const totals = useAppSelector(selectCheckoutTotals);
  const { acceptance, cardToken } = useAppSelector(selectPayment);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedData, setAcceptedData] = useState(false);
  const visible = step === 'summary' && card && delivery && lines.length > 0;

  useEffect(() => {
    if (visible) void dispatch(fetchCheckoutFees());
  }, [dispatch, visible]);

  if (!visible) return null;

  return (
    <Modal
      title="Resumen de tu compra"
      onClose={() => dispatch(checkoutClosed())}
    >
      <section className="summary__section" aria-labelledby="summary-items">
        <h3 className="summary__heading" id="summary-items">
          Productos
        </h3>
        <ul className="summary__items">
          {lines.map(({ product, quantity, lineTotal }) => (
            <li className="summary__item" key={product.id}>
              <img
                className="summary__image"
                src={productImageUrl(product.id)}
                alt=""
                width={48}
                height={48}
              />
              <div className="summary__item-info">
                <p className="summary__item-name">{product.name}</p>
                <p className="summary__muted">
                  {quantity} × {formatCOP(product.price)}
                </p>
              </div>
              <strong>{formatCOP(lineTotal)}</strong>
            </li>
          ))}
        </ul>
      </section>

      <div className="summary__details">
        <section className="summary__card" aria-labelledby="summary-card">
          <h3 className="summary__heading" id="summary-card">
            Tarjeta
          </h3>
          <p className="summary__card-number">
            <CardBrandLogo brand={card.brand} />
            <span>
              <VisuallyHidden>Terminada en </VisuallyHidden>
              <span aria-hidden="true">•••• </span>
              {card.lastFour}
            </span>
          </p>
          <p className="summary__muted">
            {card.holder} · {installmentsLabel(card.installments)}
          </p>
        </section>

        <section className="summary__card" aria-labelledby="summary-delivery">
          <h3 className="summary__heading" id="summary-delivery">
            Entrega
          </h3>
          <address className="summary__address">
            <strong>{delivery.fullName}</strong>
            <span>{delivery.address}</span>
            <span>
              {delivery.city}, {delivery.department}
            </span>
            <span className="summary__muted">
              {formatPhone(delivery.phone)} · {delivery.email}
            </span>
          </address>
        </section>
      </div>

      <section className="summary__section" aria-labelledby="summary-totals">
        <h3 className="summary__heading" id="summary-totals">
          Total a pagar
        </h3>

        {feesStatus === 'failed' ? (
          <Alert
            tone="error"
            title="No pudimos calcular el total"
            action={
              <Button onClick={() => void dispatch(fetchCheckoutFees())}>
                Reintentar
              </Button>
            }
          >
            <p>{feesError}</p>
          </Alert>
        ) : totals ? (
          <dl className="summary__totals">
            <div>
              <dt>Productos</dt>
              <dd>{formatCOP(totals.subtotal)}</dd>
            </div>
            <div>
              <dt>Tarifa base</dt>
              <dd>{formatCOP(totals.baseFee)}</dd>
            </div>
            <div>
              <dt>
                <TruckIcon size={16} /> Envío
              </dt>
              <dd>{formatCOP(totals.deliveryFee)}</dd>
            </div>
            <div className="summary__total">
              <dt>Total</dt>
              <dd>{formatCOP(totals.total)}</dd>
            </div>
          </dl>
        ) : (
          <div className="summary__totals" aria-busy="true">
            <VisuallyHidden role="status">Calculando el total…</VisuallyHidden>
            <Skeleton className="summary__skeleton" />
            <Skeleton className="summary__skeleton" />
            <Skeleton className="summary__skeleton" />
          </div>
        )}
      </section>

      {acceptance && (
        <fieldset className="summary__consent">
          <legend className="summary__heading">Autorizaciones</legend>
          <label className="summary__check">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(event) => setAcceptedTerms(event.target.checked)}
            />
            <span>
              Acepto los{' '}
              <a href={acceptance.termsUrl} target="_blank" rel="noreferrer">
                términos y condiciones
              </a>{' '}
              del proveedor de pagos.
            </span>
          </label>
          <label className="summary__check">
            <input
              type="checkbox"
              checked={acceptedData}
              onChange={(event) => setAcceptedData(event.target.checked)}
            />
            <span>
              Autorizo el{' '}
              <a
                href={acceptance.personalDataPolicyUrl}
                target="_blank"
                rel="noreferrer"
              >
                tratamiento de mis datos personales
              </a>
              .
            </span>
          </label>
        </fieldset>
      )}

      <div className="summary__actions">
        <Button
          size="lg"
          fullWidth
          icon={<LockIcon size={18} />}
          disabled={!totals || !cardToken || !acceptedTerms || !acceptedData}
          onClick={() => void dispatch(payOrder())}
        >
          {totals ? `Pagar ${formatCOP(totals.total)}` : 'Pagar'}
        </Button>
        <Button
          variant="secondary"
          size="lg"
          fullWidth
          onClick={() => dispatch(checkoutStarted())}
        >
          Editar datos
        </Button>
      </div>
    </Modal>
  );
}

import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { Modal } from '../../../shared/ui/Modal/Modal';
import { formatCOP } from '../../../shared/utils/currency';
import {
  selectCartCount,
  selectCartLines,
  selectCartSubtotal,
} from '../../cart/cart.selectors';
import { selectCheckout } from '../checkout.selectors';
import { selectPayment } from '../../payment/payment.selectors';
import { submitCard } from '../../payment/payment.thunks';
import { cartOpened, checkoutClosed } from '../checkout.slice';
import { CheckoutForm } from './CheckoutForm';
import './CheckoutModal.css';

const itemCount = (count: number): string =>
  count === 1 ? '1 producto' : `${count} productos`;

export function CheckoutModal() {
  const dispatch = useAppDispatch();
  const { step, delivery, card } = useAppSelector(selectCheckout);
  const lines = useAppSelector(selectCartLines);
  const count = useAppSelector(selectCartCount);
  const subtotal = useAppSelector(selectCartSubtotal);
  const { tokenizing, tokenError } = useAppSelector(selectPayment);

  if (step !== 'form' || lines.length === 0) return null;

  return (
    <Modal title="Pagar con tarjeta" onClose={() => dispatch(checkoutClosed())}>
      <div className="checkout-cart">
        <div>
          <p className="checkout-cart__count">{itemCount(count)}</p>
          <p className="checkout-cart__subtotal">
            Subtotal <strong>{formatCOP(subtotal)}</strong>
          </p>
        </div>
        <button
          type="button"
          className="checkout-cart__edit"
          onClick={() => dispatch(cartOpened())}
        >
          Editar carrito
        </button>
      </div>

      <CheckoutForm
        initialDelivery={delivery}
        initialCard={card}
        submitting={tokenizing}
        submitError={tokenError}
        onSubmit={(details, cardData) =>
          void dispatch(submitCard(details, cardData))
        }
      />
    </Modal>
  );
}

import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { Alert } from '../../../shared/ui/Alert/Alert';
import { Button } from '../../../shared/ui/Button/Button';
import { CardIcon } from '../../../shared/ui/icons/icons';
import { Modal } from '../../../shared/ui/Modal/Modal';
import { formatCOP } from '../../../shared/utils/currency';
import { selectCheckoutStep } from '../../checkout/checkout.selectors';
import { checkoutClosed, checkoutStarted } from '../../checkout/checkout.slice';
import { selectCartLines, selectCartSubtotal } from '../cart.selectors';
import { itemQuantityChanged, itemRemoved } from '../cart.slice';
import { CartLineItem } from './CartLineItem';
import './CartModal.css';

export function CartModal() {
  const dispatch = useAppDispatch();
  const step = useAppSelector(selectCheckoutStep);
  const lines = useAppSelector(selectCartLines);
  const subtotal = useAppSelector(selectCartSubtotal);

  if (step !== 'cart') return null;

  const close = () => dispatch(checkoutClosed());

  return (
    <Modal title="Tu carrito" onClose={close}>
      {lines.length === 0 ? (
        <Alert
          title="Tu carrito está vacío"
          action={<Button onClick={close}>Ver productos</Button>}
        >
          <p>Agrega productos desde el catálogo.</p>
        </Alert>
      ) : (
        <>
          <ul className="cart-modal__lines">
            {lines.map((line) => (
              <CartLineItem
                key={line.product.id}
                line={line}
                onQuantityChange={(quantity) =>
                  dispatch(
                    itemQuantityChanged({
                      productId: line.product.id,
                      quantity,
                      stock: line.product.stock,
                    }),
                  )
                }
                onRemove={() => dispatch(itemRemoved(line.product.id))}
              />
            ))}
          </ul>
          <p className="cart-modal__subtotal">
            <span>Subtotal</span>
            <strong>{formatCOP(subtotal)}</strong>
          </p>
          <p className="cart-modal__hint">
            La tarifa base y el envío se suman en el resumen.
          </p>
          <Button
            size="lg"
            fullWidth
            icon={<CardIcon size={18} />}
            onClick={() => dispatch(checkoutStarted())}
          >
            Pagar con tarjeta
          </Button>
        </>
      )}
    </Modal>
  );
}

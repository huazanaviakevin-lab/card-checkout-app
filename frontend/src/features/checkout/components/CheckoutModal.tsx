import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { Modal } from '../../../shared/ui/Modal/Modal';
import { formatCOP } from '../../../shared/utils/currency';
import { productImageUrl } from '../../products/product-image';
import {
  selectCheckout,
  selectCheckoutProduct,
  selectMaxQuantity,
} from '../checkout.selectors';
import {
  checkoutClosed,
  checkoutFormSubmitted,
  quantityChanged,
} from '../checkout.slice';
import { CheckoutForm } from './CheckoutForm';
import { QuantityStepper } from './QuantityStepper';
import './CheckoutModal.css';

export function CheckoutModal() {
  const dispatch = useAppDispatch();
  const { step, quantity, delivery } = useAppSelector(selectCheckout);
  const product = useAppSelector(selectCheckoutProduct);
  const maxQuantity = useAppSelector(selectMaxQuantity);

  if (step !== 'form' || !product) return null;

  return (
    <Modal title="Pagar con tarjeta" onClose={() => dispatch(checkoutClosed())}>
      <div className="checkout-product">
        <img
          className="checkout-product__image"
          src={productImageUrl(product.id)}
          alt=""
          width={64}
          height={64}
        />
        <div className="checkout-product__info">
          <p className="checkout-product__name">{product.name}</p>
          <p className="checkout-product__price">
            {formatCOP(product.price)} c/u
          </p>
        </div>
        <QuantityStepper
          value={quantity}
          max={maxQuantity}
          onChange={(value) => dispatch(quantityChanged(value))}
        />
      </div>
      <p className="checkout-product__subtotal">
        <span>Subtotal</span>
        <strong>{formatCOP(product.price * quantity)}</strong>
      </p>

      <CheckoutForm
        initialDelivery={delivery}
        onSubmit={(details) => dispatch(checkoutFormSubmitted(details))}
      />
    </Modal>
  );
}

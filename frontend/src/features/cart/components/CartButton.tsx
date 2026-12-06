import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { CartIcon } from '../../../shared/ui/icons/icons';
import { cartOpened } from '../../checkout/checkout.slice';
import { selectCartCount } from '../cart.selectors';
import './CartButton.css';

const cartLabel = (count: number): string =>
  count === 1 ? 'Carrito, 1 producto' : `Carrito, ${count} productos`;

export function CartButton() {
  const dispatch = useAppDispatch();
  const count = useAppSelector(selectCartCount);

  return (
    <button
      type="button"
      className="cart-button"
      aria-label={cartLabel(count)}
      onClick={() => dispatch(cartOpened())}
    >
      <CartIcon size={22} />
      {count > 0 && (
        <span className="cart-button__count" aria-hidden="true">
          {count}
        </span>
      )}
    </button>
  );
}

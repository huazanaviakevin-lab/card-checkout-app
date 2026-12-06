import { TrashIcon } from '../../../shared/ui/icons/icons';
import { QuantityStepper } from '../../../shared/ui/QuantityStepper/QuantityStepper';
import { formatCOP } from '../../../shared/utils/currency';
import { productImageUrl } from '../../products/product-image';
import type { CartLine } from '../cart.selectors';
import './CartLineItem.css';

interface CartLineItemProps {
  line: CartLine;
  onQuantityChange: (quantity: number) => void;
  onRemove: () => void;
}

export function CartLineItem({
  line,
  onQuantityChange,
  onRemove,
}: CartLineItemProps) {
  const { product, quantity, maxQuantity, lineTotal } = line;

  return (
    <li className="cart-line">
      <img
        className="cart-line__image"
        src={productImageUrl(product.id)}
        alt=""
        width={64}
        height={64}
      />
      <div className="cart-line__info">
        <p className="cart-line__name">{product.name}</p>
        <p className="cart-line__price">{formatCOP(product.price)} c/u</p>
        <div className="cart-line__controls">
          <QuantityStepper
            label={`Cantidad de ${product.name}`}
            value={quantity}
            max={maxQuantity}
            onChange={onQuantityChange}
          />
          <button
            type="button"
            className="cart-line__remove"
            aria-label={`Quitar ${product.name}`}
            onClick={onRemove}
          >
            <TrashIcon size={18} />
          </button>
        </div>
      </div>
      <strong className="cart-line__total">{formatCOP(lineTotal)}</strong>
    </li>
  );
}

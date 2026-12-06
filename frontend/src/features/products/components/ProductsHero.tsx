import { CardIcon, LockIcon, TruckIcon } from '../../../shared/ui/icons/icons';
import './ProductsHero.css';

const HIGHLIGHTS = [
  { icon: CardIcon, text: 'Paga con Visa o Mastercard' },
  { icon: TruckIcon, text: 'Envío a todo Colombia' },
  { icon: LockIcon, text: 'Tus datos viajan cifrados' },
];

export function ProductsHero() {
  return (
    <section className="products-hero" aria-labelledby="products-title">
      <p className="products-hero__eyebrow">Tienda de tecnología</p>
      <h1 className="products-hero__title" id="products-title">
        Tecnología para tu día a día
      </h1>
      <p className="products-hero__lead">
        Elige tu producto, paga con tarjeta y recíbelo en la puerta de tu casa.
      </p>
      <ul className="products-hero__highlights">
        {HIGHLIGHTS.map(({ icon: Icon, text }) => (
          <li key={text} className="products-hero__highlight">
            <Icon size={18} />
            {text}
          </li>
        ))}
      </ul>
    </section>
  );
}

import type { CardBrand } from '../card';
import './CardBrandLogo.css';

interface CardBrandLogoProps {
  brand: CardBrand;
  muted?: boolean;
}

export function CardBrandLogo({ brand, muted = false }: CardBrandLogoProps) {
  const className = `card-brand${muted ? ' card-brand--muted' : ''}`;

  if (brand === 'VISA') {
    return (
      <svg
        className={className}
        viewBox="0 0 48 30"
        role="img"
        aria-label="VISA"
      >
        <rect
          x="0.5"
          y="0.5"
          width="47"
          height="29"
          rx="5"
          fill="#fff"
          stroke="#e2e8f0"
        />
        <text
          x="24"
          y="20"
          textAnchor="middle"
          fontFamily="Arial, sans-serif"
          fontSize="13"
          fontStyle="italic"
          fontWeight="800"
          fill="#1a1f71"
        >
          VISA
        </text>
      </svg>
    );
  }

  return (
    <svg
      className={className}
      viewBox="0 0 48 30"
      role="img"
      aria-label="Mastercard"
    >
      <rect
        x="0.5"
        y="0.5"
        width="47"
        height="29"
        rx="5"
        fill="#fff"
        stroke="#e2e8f0"
      />
      <circle cx="19" cy="15" r="9" fill="#eb001b" />
      <circle cx="29" cy="15" r="9" fill="#f79e1b" />
      <path d="M24 7.5a9 9 0 0 1 0 15 9 9 0 0 1 0-15Z" fill="#ff5f00" />
    </svg>
  );
}

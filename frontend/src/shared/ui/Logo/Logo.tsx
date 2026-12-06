import { useId } from 'react';
import './Logo.css';

export const STORE_NAME = 'Kevin Huaza Shop';

interface LogoMarkProps {
  size?: number;
}

export function LogoMark({ size = 40 }: LogoMarkProps) {
  const gradientId = useId();

  return (
    <svg
      className="logo__mark"
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="6"
          y1="8"
          x2="42"
          y2="46"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#4f46e5" />
          <stop offset="0.55" stopColor="#7c3aed" />
          <stop offset="1" stopColor="#06b6d4" />
        </linearGradient>
      </defs>
      <path
        d="M17 17v-4a7 7 0 0 1 14 0v4"
        fill="none"
        stroke="#4f46e5"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M9.6 17h28.8a2 2 0 0 1 2 1.8l2 22.5a4 4 0 0 1-4 4.4H9.6a4 4 0 0 1-4-4.4l2-22.5a2 2 0 0 1 2-1.8Z"
        fill={`url(#${gradientId})`}
      />
      <path
        d="M19 24.5v14M29.5 24.5 21.5 31.5l8 7"
        fill="none"
        stroke="#fff"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="35" cy="23" r="1.8" fill="#a5f3fc" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="logo" aria-label={STORE_NAME} role="img">
      <LogoMark />
      <span className="logo__text" aria-hidden="true">
        <span className="logo__name">Kevin Huaza</span>
        <span className="logo__tag">Shop</span>
      </span>
    </span>
  );
}

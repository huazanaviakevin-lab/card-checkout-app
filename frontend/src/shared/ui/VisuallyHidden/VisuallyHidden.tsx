import type { HTMLAttributes, ReactNode } from 'react';
import './VisuallyHidden.css';

interface VisuallyHiddenProps extends HTMLAttributes<HTMLSpanElement> {
  children: ReactNode;
}

export function VisuallyHidden({ children, ...props }: VisuallyHiddenProps) {
  return (
    <span className="visually-hidden" {...props}>
      {children}
    </span>
  );
}

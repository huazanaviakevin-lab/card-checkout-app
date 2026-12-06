import type { ReactNode } from 'react';
import './Badge.css';

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger';

interface BadgeProps {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}

export function Badge({ tone = 'neutral', className, children }: BadgeProps) {
  const classes = ['badge', `badge--${tone}`, className]
    .filter(Boolean)
    .join(' ');
  return <span className={classes}>{children}</span>;
}

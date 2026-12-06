import type { ReactNode } from 'react';
import { AlertIcon, InboxIcon } from '../icons/icons';
import './Alert.css';

export type AlertTone = 'info' | 'error';

interface AlertProps {
  tone?: AlertTone;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}

export function Alert({ tone = 'info', title, children, action }: AlertProps) {
  const Icon = tone === 'error' ? AlertIcon : InboxIcon;

  return (
    <div
      className={`alert alert--${tone}`}
      role={tone === 'error' ? 'alert' : undefined}
    >
      <span className="alert__icon">
        <Icon size={28} />
      </span>
      <p className="alert__title">{title}</p>
      {children && <div className="alert__body">{children}</div>}
      {action && <div className="alert__action">{action}</div>}
    </div>
  );
}

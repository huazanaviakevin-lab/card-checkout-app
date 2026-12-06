import type { ReactNode } from 'react';
import { LockIcon } from '../icons/icons';
import { Logo, STORE_NAME } from '../Logo/Logo';
import './AppLayout.css';

const CURRENT_YEAR = new Date().getFullYear();

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="app-layout">
      <header className="app-layout__header">
        <div className="app-layout__bar">
          <a className="app-layout__brand" href="/">
            <Logo />
          </a>
          <p className="app-layout__secure">
            <LockIcon size={16} />
            Pago seguro
          </p>
        </div>
      </header>
      <main className="app-layout__main">{children}</main>
      <footer className="app-layout__footer">
        <p className="app-layout__footer-brand">
          © {CURRENT_YEAR} {STORE_NAME}
        </p>
        <p>Precios en pesos colombianos (COP) · Pagos en ambiente de pruebas</p>
      </footer>
    </div>
  );
}

import type { ReactNode } from 'react';
import './AppLayout.css';

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="app-layout">
      <header className="app-layout__header">
        <p className="app-layout__brand">Checkout</p>
      </header>
      <main className="app-layout__main">{children}</main>
    </div>
  );
}

import { render, screen } from '@testing-library/react';
import { AppLayout } from './AppLayout';

describe('AppLayout', () => {
  it('shows the brand and renders its content inside main', () => {
    render(
      <AppLayout>
        <p>content</p>
      </AppLayout>,
    );

    expect(
      screen.getByRole('link', { name: 'Kevin Huaza Shop' }),
    ).toHaveAttribute('href', '/');
    expect(screen.getByRole('main')).toHaveTextContent('content');
  });

  it('shows the header actions', () => {
    render(
      <AppLayout actions={<button type="button">Carrito</button>}>
        <p>content</p>
      </AppLayout>,
    );

    expect(screen.getByRole('banner')).toContainElement(
      screen.getByRole('button', { name: 'Carrito' }),
    );
  });
});

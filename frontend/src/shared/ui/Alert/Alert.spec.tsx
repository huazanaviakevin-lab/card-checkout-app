import { render, screen } from '@testing-library/react';
import { Alert } from './Alert';

describe('Alert', () => {
  it('announces errors with their details and action', () => {
    render(
      <Alert
        tone="error"
        title="Algo falló"
        action={<button>Reintentar</button>}
      >
        <p>Sin conexión</p>
      </Alert>,
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Algo falló');
    expect(alert).toHaveTextContent('Sin conexión');
    expect(
      screen.getByRole('button', { name: 'Reintentar' }),
    ).toBeInTheDocument();
  });

  it('shows an informative message without the alert role', () => {
    render(<Alert title="Sin productos" />);

    expect(screen.getByText('Sin productos')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

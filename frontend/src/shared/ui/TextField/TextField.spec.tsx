import { render, screen } from '@testing-library/react';
import { TextField } from './TextField';

describe('TextField', () => {
  it('links the label and the hint to the input', () => {
    render(<TextField label="Correo" hint="Te enviamos el recibo" />);

    const input = screen.getByLabelText('Correo');
    expect(input).toHaveAccessibleDescription('Te enviamos el recibo');
    expect(input).not.toHaveAttribute('aria-invalid');
  });

  it('marks the input as invalid and shows the error instead of the hint', () => {
    render(
      <TextField
        label="Correo"
        hint="Te enviamos el recibo"
        error="El correo no es válido"
        adornment={<span>@</span>}
      />,
    );

    const input = screen.getByLabelText('Correo');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('El correo no es válido');
    expect(screen.getByText('@')).toBeInTheDocument();
  });
});

import { render, screen } from '@testing-library/react';
import { VisuallyHidden } from './VisuallyHidden';

describe('VisuallyHidden', () => {
  it('keeps the text available to screen readers', () => {
    render(<VisuallyHidden role="status">Cargando…</VisuallyHidden>);

    expect(screen.getByRole('status')).toHaveTextContent('Cargando…');
    expect(screen.getByRole('status')).toHaveClass('visually-hidden');
  });
});

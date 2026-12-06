import { render, screen } from '@testing-library/react';
import { Badge } from './Badge';

describe('Badge', () => {
  it('uses the neutral tone by default', () => {
    render(<Badge>Nuevo</Badge>);

    expect(screen.getByText('Nuevo')).toHaveClass('badge', 'badge--neutral');
  });

  it('applies the given tone and class', () => {
    render(
      <Badge tone="danger" className="extra">
        Agotado
      </Badge>,
    );

    expect(screen.getByText('Agotado')).toHaveClass('badge--danger', 'extra');
  });
});

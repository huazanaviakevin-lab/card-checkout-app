import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from './Button';

describe('Button', () => {
  it('is a primary button by default that does not submit forms', () => {
    render(<Button>Pagar</Button>);

    const button = screen.getByRole('button', { name: 'Pagar' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveClass('button', 'button--primary', 'button--md');
  });

  it('applies the variant, size, width and extra classes', () => {
    render(
      <Button variant="secondary" size="lg" fullWidth className="extra">
        Volver
      </Button>,
    );

    expect(screen.getByRole('button')).toHaveClass(
      'button--secondary',
      'button--lg',
      'button--full',
      'extra',
    );
  });

  it('calls onClick unless it is disabled', async () => {
    const onClick = jest.fn();
    const { rerender } = render(<Button onClick={onClick}>Ok</Button>);

    await userEvent.click(screen.getByRole('button'));
    rerender(
      <Button onClick={onClick} disabled>
        Ok
      </Button>,
    );
    await userEvent.click(screen.getByRole('button'));

    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

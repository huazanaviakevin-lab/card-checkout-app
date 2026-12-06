import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QuantityStepper } from './QuantityStepper';

describe('QuantityStepper', () => {
  it('changes the value by one unit', async () => {
    const onChange = jest.fn();
    render(<QuantityStepper value={2} max={5} onChange={onChange} />);

    await userEvent.click(
      screen.getByRole('button', { name: 'Aumentar cantidad' }),
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Disminuir cantidad' }),
    );

    expect(onChange.mock.calls).toEqual([[3], [1]]);
    expect(screen.getByRole('status')).toHaveTextContent('2');
  });

  it('disables the buttons at the limits', () => {
    render(<QuantityStepper value={1} max={1} onChange={jest.fn()} />);

    expect(
      screen.getByRole('button', { name: 'Aumentar cantidad' }),
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Disminuir cantidad' }),
    ).toBeDisabled();
  });
});

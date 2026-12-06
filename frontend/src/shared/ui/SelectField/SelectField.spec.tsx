import { render, screen } from '@testing-library/react';
import { SelectField } from './SelectField';

const options = [
  { value: '1', label: '1 cuota' },
  { value: '3', label: '3 cuotas' },
];

describe('SelectField', () => {
  it('renders the options under its label', () => {
    render(<SelectField label="Cuotas" options={options} defaultValue="3" />);

    expect(screen.getByLabelText('Cuotas')).toHaveValue('3');
    expect(screen.getAllByRole('option')).toHaveLength(2);
  });

  it('shows the error', () => {
    render(<SelectField label="Cuotas" options={options} error="Elige" />);

    expect(screen.getByLabelText('Cuotas')).toHaveAccessibleDescription(
      'Elige',
    );
  });
});

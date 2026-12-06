import { render, screen } from '@testing-library/react';
import { App } from './App';

describe('App', () => {
  it('renders the page inside the app layout', () => {
    render(<App />);

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Productos' }),
    ).toBeInTheDocument();
  });
});

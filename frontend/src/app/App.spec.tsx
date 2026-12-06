import { screen } from '@testing-library/react';
import { renderWithStore } from '../test/render';
import { App } from './App';

describe('App', () => {
  it('renders the products page inside the app layout', async () => {
    renderWithStore(<App />);

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Tecnología para tu día a día',
      }),
    ).toBeInTheDocument();
    expect(await screen.findAllByRole('article')).not.toHaveLength(0);
  });
});

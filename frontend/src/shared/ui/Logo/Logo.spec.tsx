import { render, screen } from '@testing-library/react';
import { Logo, STORE_NAME } from './Logo';

describe('Logo', () => {
  it('exposes the store name as one accessible image', () => {
    render(<Logo />);

    expect(screen.getByRole('img', { name: STORE_NAME })).toBeInTheDocument();
  });

  it('gives each logo its own gradient id', () => {
    const { container } = render(
      <>
        <Logo />
        <Logo />
      </>,
    );

    const ids = [...container.querySelectorAll('linearGradient')].map(
      (gradient) => gradient.id,
    );
    expect(new Set(ids).size).toBe(2);
  });
});

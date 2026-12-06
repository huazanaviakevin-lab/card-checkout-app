import { render } from '@testing-library/react';
import { Skeleton } from './Skeleton';

describe('Skeleton', () => {
  it('renders a placeholder hidden from assistive technology', () => {
    const { container } = render(<Skeleton className="line" />);

    expect(container.firstChild).toHaveClass('skeleton', 'line');
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
  });
});

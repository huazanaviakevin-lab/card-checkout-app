import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Modal } from './Modal';

const renderModal = (onClose = jest.fn()) => {
  const opener = document.createElement('button');
  document.body.appendChild(opener);
  opener.focus();
  const view = render(
    <Modal title="Pagar" onClose={onClose}>
      <p>contenido</p>
    </Modal>,
  );
  return { ...view, onClose, opener };
};

describe('Modal', () => {
  afterEach(() => {
    document.querySelectorAll('body > button').forEach((node) => node.remove());
  });

  it('renders an accessible dialog, focuses it and locks the page scroll', () => {
    renderModal();

    const dialog = screen.getByRole('dialog', { name: 'Pagar' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveFocus();
    expect(dialog).toHaveTextContent('contenido');
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('closes with the close button, Escape and a click on the backdrop', async () => {
    const { onClose } = renderModal();

    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('dialog').parentElement!);
    await userEvent.click(screen.getByText('contenido'));

    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('restores the scroll and the focus when it is removed', () => {
    const { unmount, opener } = renderModal();

    unmount();

    expect(document.body.style.overflow).toBe('');
    expect(opener).toHaveFocus();
  });

  it('is centered by default and can stay docked to the bottom', () => {
    const { rerender } = render(
      <Modal title="Centro" onClose={jest.fn()}>
        <p>a</p>
      </Modal>,
    );
    expect(screen.getByRole('dialog').parentElement).toHaveClass(
      'modal-overlay--center',
    );

    rerender(
      <Modal title="Abajo" placement="bottom" onClose={jest.fn()}>
        <p>a</p>
      </Modal>,
    );
    expect(screen.getByRole('dialog').parentElement).toHaveClass(
      'modal-overlay--bottom',
    );
  });

  it('cannot be closed when it is not dismissible', async () => {
    const onClose = jest.fn();
    render(
      <Modal title="Procesando" dismissible={false} onClose={onClose}>
        <p>espera</p>
      </Modal>,
    );

    expect(
      screen.queryByRole('button', { name: 'Cerrar' }),
    ).not.toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('dialog').parentElement!);

    expect(onClose).not.toHaveBeenCalled();
  });
});

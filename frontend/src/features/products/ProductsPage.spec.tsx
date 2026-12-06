import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeExtra, PRODUCTS, renderWithStore } from '../../test/render';
import { ProductsPage } from './ProductsPage';

describe('ProductsPage', () => {
  it('shows a loading state and then the products', async () => {
    renderWithStore(<ProductsPage />);

    expect(screen.getByRole('status')).toHaveTextContent('Cargando productos');
    expect(await screen.findAllByRole('article')).toHaveLength(PRODUCTS.length);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('does not request the products again when they are loaded', () => {
    const extra = fakeExtra();
    renderWithStore(<ProductsPage />, {
      extra,
      preloadedState: {
        products: { items: PRODUCTS, status: 'succeeded', error: null },
      },
    });

    expect(screen.getAllByRole('article')).toHaveLength(PRODUCTS.length);
    expect(extra.productsApi.getProducts).not.toHaveBeenCalled();
  });

  it('shows an empty message when there are no products', async () => {
    renderWithStore(<ProductsPage />, {
      extra: fakeExtra({
        productsApi: { getProducts: jest.fn().mockResolvedValue([]) },
      }),
    });

    expect(
      await screen.findByText('No hay productos disponibles por ahora.'),
    ).toBeInTheDocument();
  });

  it('shows the error and retries on demand', async () => {
    const getProducts = jest
      .fn()
      .mockRejectedValueOnce(new Error('No hay conexión con el servidor'))
      .mockResolvedValueOnce(PRODUCTS);
    renderWithStore(<ProductsPage />, {
      extra: fakeExtra({ productsApi: { getProducts } }),
    });

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('No hay conexión con el servidor');

    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    await waitFor(() =>
      expect(screen.getAllByRole('article')).toHaveLength(PRODUCTS.length),
    );
    expect(getProducts).toHaveBeenCalledTimes(2);
  });

  it('adds a product to the cart and shows how many units it has', async () => {
    const { store } = renderWithStore(<ProductsPage />, {
      preloadedState: {
        products: { items: PRODUCTS, status: 'succeeded', error: null },
      },
    });

    await userEvent.click(
      screen.getAllByRole('button', { name: 'Agregar al carrito' })[0],
    );

    expect(store.getState().cart.items).toEqual([
      { productId: PRODUCTS[0].id, quantity: 1 },
    ]);
    expect(screen.getByText('1 en el carrito')).toBeInTheDocument();
  });
});

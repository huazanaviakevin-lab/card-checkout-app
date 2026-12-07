import type { HttpClient } from '../../shared/api/http-client';
import { PAYMENT_CONFIG, transactionWith } from '../../test/payment';
import {
  CARD_REJECTED_MESSAGE,
  createPaymentApi,
  PROVIDER_UNREACHABLE_MESSAGE,
} from './payment.api';

const card = {
  number: '4242424242424242',
  cvc: '123',
  expMonth: '12',
  expYear: '29',
  holder: 'ANA GOMEZ',
};

const fakeHttp = (): HttpClient => ({
  get: jest.fn(),
  post: jest.fn(),
});

const jsonResponse = (status: number, body: unknown) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  }) as Response;

describe('createPaymentApi', () => {
  it('reads the payment config from our API', async () => {
    const http = fakeHttp();
    (http.get as jest.Mock).mockResolvedValue(PAYMENT_CONFIG);

    await expect(createPaymentApi(http).getConfig()).resolves.toBe(
      PAYMENT_CONFIG,
    );
    expect(http.get).toHaveBeenCalledWith('/payments/config');
  });

  describe('tokenizeCard', () => {
    it('sends the card straight to the provider with the public key', async () => {
      const fetchFn = jest
        .fn()
        .mockResolvedValue(jsonResponse(201, { data: { id: 'tok_1' } }));

      const token = await createPaymentApi(fakeHttp(), fetchFn).tokenizeCard(
        PAYMENT_CONFIG,
        card,
      );

      expect(token).toBe('tok_1');
      expect(fetchFn).toHaveBeenCalledWith(PAYMENT_CONFIG.cardTokenUrl, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer pub_test',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          number: '4242424242424242',
          cvc: '123',
          exp_month: '12',
          exp_year: '29',
          card_holder: 'ANA GOMEZ',
        }),
        signal: expect.any(AbortSignal),
      });
    });

    it.each([
      ['the provider rejects the card', jsonResponse(422, { error: {} })],
      ['the answer has no token', jsonResponse(201, { data: {} })],
      [
        'the answer is not JSON',
        {
          ok: true,
          status: 201,
          json: () => Promise.reject(new SyntaxError('bad')),
        } as Response,
      ],
    ])('fails with a friendly message when %s', async (_case, response) => {
      const fetchFn = jest.fn().mockResolvedValue(response);

      await expect(
        createPaymentApi(fakeHttp(), fetchFn).tokenizeCard(
          PAYMENT_CONFIG,
          card,
        ),
      ).rejects.toThrow(CARD_REJECTED_MESSAGE);
    });

    it('fails when the provider cannot be reached', async () => {
      const fetchFn = jest.fn().mockRejectedValue(new TypeError('offline'));

      await expect(
        createPaymentApi(fakeHttp(), fetchFn).tokenizeCard(
          PAYMENT_CONFIG,
          card,
        ),
      ).rejects.toThrow(PROVIDER_UNREACHABLE_MESSAGE);
    });

    it('uses the global fetch by default', async () => {
      const original = globalThis.fetch;
      globalThis.fetch = jest
        .fn()
        .mockResolvedValue(jsonResponse(201, { data: { id: 'tok_2' } }));
      try {
        await expect(
          createPaymentApi(fakeHttp()).tokenizeCard(PAYMENT_CONFIG, card),
        ).resolves.toBe('tok_2');
      } finally {
        globalThis.fetch = original;
      }
    });
  });

  it('creates the customer, the delivery and the transaction', async () => {
    const http = fakeHttp();
    (http.post as jest.Mock)
      .mockResolvedValueOnce({ id: 'c1' })
      .mockResolvedValueOnce({ id: 'd1' })
      .mockResolvedValueOnce({
        ...transactionWith('PENDING'),
        items: [],
        customerId: 'c1',
      });
    const api = createPaymentApi(http);
    const customer = { fullName: 'Ana', email: 'a@b.co', phone: '3001234567' };
    const delivery = {
      customerId: 'c1',
      address: 'Calle 1',
      city: 'Bogotá',
      department: 'Cundinamarca',
    };
    const transaction = {
      id: 'tx-1',
      items: [{ productId: 'p1', quantity: 1 }],
      customerId: 'c1',
      deliveryId: 'd1',
      cardToken: 'tok_1',
      installments: 1,
      acceptanceToken: 'a',
      acceptPersonalAuth: 'b',
    };

    expect(await api.createCustomer(customer)).toEqual({ id: 'c1' });
    expect(await api.createDelivery(delivery)).toEqual({ id: 'd1' });
    expect(await api.createTransaction(transaction)).toEqual(
      transactionWith('PENDING'),
    );
    expect(http.post).toHaveBeenNthCalledWith(1, '/customers', customer);
    expect(http.post).toHaveBeenNthCalledWith(2, '/deliveries', delivery);
    expect(http.post).toHaveBeenNthCalledWith(3, '/transactions', transaction);
  });

  it('reads a transaction by id', async () => {
    const http = fakeHttp();
    (http.get as jest.Mock).mockResolvedValue(transactionWith('APPROVED'));

    await expect(
      createPaymentApi(http).getTransaction('tx 1'),
    ).resolves.toEqual(transactionWith('APPROVED'));
    expect(http.get).toHaveBeenCalledWith('/transactions/tx%201');
  });
});

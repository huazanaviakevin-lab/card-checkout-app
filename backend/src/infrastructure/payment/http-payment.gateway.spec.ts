import { Logger } from '@nestjs/common';
import { createHash } from 'crypto';
import { CardPaymentRequest } from '../../application/ports/payment-gateway';
import {
  buildIntegritySignature,
  HttpPaymentGateway,
  PaymentProviderError,
} from './http-payment.gateway';

const config = {
  apiUrl: 'https://sandbox.example.com/v1',
  publicKey: 'pub_test',
  privateKey: 'prv_test',
  integrityKey: 'integrity_test',
  timeoutMs: 5000,
};

const request: CardPaymentRequest = {
  reference: 'ref-1',
  amountInCents: 20290000,
  customerEmail: 'ana@example.com',
  cardToken: 'tok_test_1',
  installments: 2,
  acceptanceToken: 'acceptance',
  acceptPersonalAuth: 'personal',
};

const jsonResponse = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const gatewayAnswering = (response: Response | Error) => {
  const fetchFn = jest.fn(() =>
    response instanceof Error
      ? Promise.reject(response)
      : Promise.resolve(response),
  );
  return {
    fetchFn,
    gateway: new HttpPaymentGateway(config, fetchFn as typeof fetch),
  };
};

describe('buildIntegritySignature', () => {
  it('hashes reference, amount, currency and key with SHA-256', () => {
    const expected = createHash('sha256')
      .update('ref-120290000COPintegrity_test')
      .digest('hex');

    expect(buildIntegritySignature('ref-1', 20290000, 'integrity_test')).toBe(
      expected,
    );
  });
});

describe('HttpPaymentGateway', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('payWithCard', () => {
    it('creates a card payment and returns its id and status', async () => {
      const { fetchFn, gateway } = gatewayAnswering(
        jsonResponse(201, { data: { id: 'prov-1', status: 'PENDING' } }),
      );

      const result = await gateway.payWithCard(request);

      expect(result).toEqual({ id: 'prov-1', status: 'PENDING' });
      const [url, init] = fetchFn.mock.calls[0] as unknown as [
        string,
        RequestInit,
      ];
      expect(url).toBe('https://sandbox.example.com/v1/transactions');
      expect(init.method).toBe('POST');
      expect(init.headers).toMatchObject({
        Authorization: 'Bearer prv_test',
      });
      expect(JSON.parse(init.body as string)).toEqual({
        acceptance_token: 'acceptance',
        accept_personal_auth: 'personal',
        amount_in_cents: 20290000,
        currency: 'COP',
        signature: buildIntegritySignature('ref-1', 20290000, 'integrity_test'),
        customer_email: 'ana@example.com',
        reference: 'ref-1',
        payment_method: {
          type: 'CARD',
          token: 'tok_test_1',
          installments: 2,
        },
      });
    });

    it('throws a provider error when the request is rejected', async () => {
      const { gateway } = gatewayAnswering(
        jsonResponse(422, { error: { type: 'INPUT_VALIDATION_ERROR' } }),
      );

      const failure = gateway.payWithCard(request);

      await expect(failure).rejects.toBeInstanceOf(PaymentProviderError);
      await expect(failure).rejects.toMatchObject({ status: 422 });
    });

    it('throws a provider error when the response is not JSON', async () => {
      const { gateway } = gatewayAnswering(
        new Response('Bad gateway', { status: 502 }),
      );

      await expect(gateway.payWithCard(request)).rejects.toMatchObject({
        message: 'Payment provider rejected the request',
        status: 502,
      });
    });

    it('throws a provider error when the provider is unreachable', async () => {
      const { gateway } = gatewayAnswering(new Error('ECONNREFUSED'));

      await expect(gateway.payWithCard(request)).rejects.toThrow(
        'Payment provider is unreachable',
      );
    });
  });

  describe('findPayment', () => {
    it('reads the payment status', async () => {
      const { fetchFn, gateway } = gatewayAnswering(
        jsonResponse(200, { data: { id: 'prov-1', status: 'APPROVED' } }),
      );

      const result = await gateway.findPayment('prov-1');

      expect(result).toEqual({ id: 'prov-1', status: 'APPROVED' });
      const [url, init] = fetchFn.mock.calls[0] as unknown as [
        string,
        RequestInit,
      ];
      expect(url).toBe('https://sandbox.example.com/v1/transactions/prov-1');
      expect(init.method).toBe('GET');
      expect(init.body).toBeUndefined();
    });

    it.each([
      ['an unknown status', { data: { id: 'prov-1', status: 'WEIRD' } }],
      ['a missing id', { data: { status: 'APPROVED' } }],
      ['no data', {}],
    ])('throws when the response has %s', async (_case, body) => {
      const { gateway } = gatewayAnswering(jsonResponse(200, body));

      await expect(gateway.findPayment('prov-1')).rejects.toThrow(
        'Unexpected payment provider response',
      );
    });
  });

  describe('getAcceptanceTokens', () => {
    const merchant = {
      data: {
        presigned_acceptance: {
          acceptance_token: 'acceptance',
          permalink: 'https://sandbox.example.com/terms.pdf',
        },
        presigned_personal_data_auth: {
          acceptance_token: 'personal',
          permalink: 'https://sandbox.example.com/data.pdf',
        },
      },
    };

    it('asks the merchant by its public key and returns the tokens', async () => {
      const { gateway, fetchFn } = gatewayAnswering(
        jsonResponse(200, merchant),
      );

      await expect(gateway.getAcceptanceTokens()).resolves.toEqual({
        acceptanceToken: 'acceptance',
        termsUrl: 'https://sandbox.example.com/terms.pdf',
        personalDataAuthToken: 'personal',
        personalDataPolicyUrl: 'https://sandbox.example.com/data.pdf',
      });
      expect(fetchFn).toHaveBeenCalledWith(
        'https://sandbox.example.com/v1/merchants/pub_test',
        expect.objectContaining({ method: 'GET' }),
      );
    });

    it.each([
      ['no data', {}],
      [
        'a missing personal data token',
        {
          data: {
            presigned_acceptance: merchant.data.presigned_acceptance,
          },
        },
      ],
      [
        'an empty acceptance token',
        {
          data: {
            ...merchant.data,
            presigned_acceptance: { acceptance_token: '', permalink: 'x' },
          },
        },
      ],
    ])('throws when the response has %s', async (_case, body) => {
      const { gateway } = gatewayAnswering(jsonResponse(200, body));

      await expect(gateway.getAcceptanceTokens()).rejects.toThrow(
        'Unexpected payment provider response',
      );
    });

    it('throws when the provider rejects the request', async () => {
      const { gateway } = gatewayAnswering(jsonResponse(404, {}));

      await expect(gateway.getAcceptanceTokens()).rejects.toBeInstanceOf(
        PaymentProviderError,
      );
    });
  });

  it('uses the global fetch by default', () => {
    expect(new HttpPaymentGateway(config)).toBeInstanceOf(HttpPaymentGateway);
  });
});

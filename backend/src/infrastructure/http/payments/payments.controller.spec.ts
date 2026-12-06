import { INestApplication, Logger } from '@nestjs/common';
import request from 'supertest';
import { PaymentGateway } from '../../../application/ports/payment-gateway';
import { GetPaymentConfigUseCase } from '../../../application/use-cases/get-payment-config.use-case';
import {
  FakePaymentGateway,
  TEST_ACCEPTANCE,
} from '../../../application/use-cases/transaction.test-helpers';
import { createTestApp } from '../utils/test-app.test-helpers';
import { PaymentsController } from './payments.controller';

const publicConfig = {
  publicKey: 'pub_test',
  cardTokenUrl: 'https://provider.test/v1/tokens/cards',
};

const createApp = (gateway: PaymentGateway): Promise<INestApplication> =>
  createTestApp({
    controllers: [PaymentsController],
    providers: [
      {
        provide: GetPaymentConfigUseCase,
        useValue: new GetPaymentConfigUseCase(gateway, publicConfig),
      },
    ],
  });

describe('PaymentsController', () => {
  let app: INestApplication;

  afterEach(async () => {
    await app.close();
  });

  it('GET /payments/config returns the public key and fresh tokens without caching', async () => {
    app = await createApp(new FakePaymentGateway());

    const response = await request(app.getHttpServer())
      .get('/api/v1/payments/config')
      .expect(200);

    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toEqual({ ...publicConfig, ...TEST_ACCEPTANCE });
  });

  it('GET /payments/config answers 503 when the provider is down', async () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    app = await createApp({
      payWithCard: jest.fn(),
      findPayment: jest.fn(),
      getAcceptanceTokens: jest
        .fn()
        .mockRejectedValue(new Error('secret detail')),
    });

    const response = await request(app.getHttpServer())
      .get('/api/v1/payments/config')
      .expect(503);

    expect(response.body.message).toBe(
      'The payment provider is not available, try again',
    );
    expect(JSON.stringify(response.body)).not.toContain('secret detail');
  });
});

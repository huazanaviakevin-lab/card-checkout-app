import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { CHECKOUT_FEES } from '../../../application/ports/payment-gateway';
import { TransactionRepository } from '../../../application/ports/transaction.repository';
import { CreateTransactionUseCase } from '../../../application/use-cases/create-transaction.use-case';
import {
  buildCustomer,
  InMemoryCustomerRepository,
} from '../../../application/use-cases/customer.test-helpers';
import {
  buildDelivery,
  InMemoryDeliveryRepository,
} from '../../../application/use-cases/delivery.test-helpers';
import { GetTransactionByIdUseCase } from '../../../application/use-cases/get-transaction-by-id.use-case';
import {
  buildProduct,
  InMemoryProductRepository,
} from '../../../application/use-cases/product.test-helpers';
import { SettleTransaction } from '../../../application/use-cases/settle-transaction';
import {
  buildTransaction,
  FakePaymentGateway,
  InMemoryTransactionRepository,
  TEST_FEES,
} from '../../../application/use-cases/transaction.test-helpers';
import { createTestApp } from '../utils/test-app.test-helpers';
import { TransactionsController } from './transactions.controller';

const NEW_ID = '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f';
const MISSING_ID = '00000000-0000-4000-8000-000000000000';
const product = buildProduct({ stock: 5 });
const customer = buildCustomer();
const delivery = buildDelivery({ customerId: customer.id });
const existing = buildTransaction({ status: 'APPROVED' });

const validBody = {
  items: [{ productId: product.id, quantity: 1 }],
  customerId: customer.id,
  deliveryId: delivery.id,
  cardToken: 'tok_test_123',
  installments: 1,
  acceptanceToken: 'acceptance-token',
  acceptPersonalAuth: 'personal-auth-token',
};

const createApp = (
  transactions: TransactionRepository,
): Promise<INestApplication> => {
  const products = new InMemoryProductRepository([product]);
  const deliveries = new InMemoryDeliveryRepository([delivery]);
  const gateway = new FakePaymentGateway();
  const settle = new SettleTransaction(transactions, products, deliveries);
  return createTestApp({
    controllers: [TransactionsController],
    providers: [
      {
        provide: CreateTransactionUseCase,
        useValue: new CreateTransactionUseCase(
          transactions,
          products,
          new InMemoryCustomerRepository([customer]),
          deliveries,
          gateway,
          settle,
          TEST_FEES,
          () => NEW_ID,
        ),
      },
      {
        provide: GetTransactionByIdUseCase,
        useValue: new GetTransactionByIdUseCase(transactions, gateway, settle),
      },
      { provide: CHECKOUT_FEES, useValue: TEST_FEES },
    ],
  });
};

describe('TransactionsController', () => {
  describe('with a working storage', () => {
    let app: INestApplication;

    beforeEach(async () => {
      app = await createApp(new InMemoryTransactionRepository([existing]));
    });

    afterEach(async () => {
      await app.close();
    });

    it('GET /transactions/fees returns the checkout fees', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/transactions/fees')
        .expect(200);

      expect(response.body).toEqual({
        baseFee: 3000,
        deliveryFee: 10000,
        currency: 'COP',
      });
    });

    it('POST /transactions creates a pending transaction', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/transactions')
        .send(validBody)
        .expect(201);

      expect(response.body).toEqual({
        id: NEW_ID,
        reference: NEW_ID,
        status: 'PENDING',
        customerId: customer.id,
        deliveryId: delivery.id,
        items: [
          {
            productId: product.id,
            quantity: 1,
            unitPrice: 189900,
            lineTotal: 189900,
          },
        ],
        subtotal: 189900,
        baseFee: 3000,
        deliveryFee: 10000,
        total: 202900,
        currency: 'COP',
      });
      expect(JSON.stringify(response.body)).not.toContain('tok_test_123');
    });

    it.each([
      ['no items', { items: [] }],
      ['items that are not a list', { items: 'abc' }],
      [
        'more than 20 items',
        {
          items: Array.from({ length: 21 }, () => ({
            productId: product.id,
            quantity: 1,
          })),
        },
      ],
      [
        'a quantity of zero',
        { items: [{ productId: product.id, quantity: 0 }] },
      ],
      [
        'a quantity above the limit',
        { items: [{ productId: product.id, quantity: 11 }] },
      ],
      [
        'a product id that is not a UUID',
        { items: [{ productId: 'abc', quantity: 1 }] },
      ],
      [
        'an unknown field in an item',
        { items: [{ productId: product.id, quantity: 1, price: 1 }] },
      ],
      [
        'a repeated product',
        {
          items: [
            { productId: product.id, quantity: 1 },
            { productId: product.id, quantity: 1 },
          ],
        },
      ],
      ['an empty card token', { cardToken: '' }],
      ['an id that is not a UUID v4', { id: 'tx-1' }],
      ['raw card data', { cardNumber: '4242424242424242' }],
    ])('POST /transactions answers 400 for %s', async (_case, overrides) => {
      await request(app.getHttpServer())
        .post('/api/v1/transactions')
        .send({ ...validBody, ...overrides })
        .expect(400);
    });

    it('POST /transactions keeps the id chosen by the client', async () => {
      const clientId = '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a';

      const response = await request(app.getHttpServer())
        .post('/api/v1/transactions')
        .send({ ...validBody, id: clientId })
        .expect(201);

      expect(response.body).toMatchObject({
        id: clientId,
        reference: clientId,
      });
    });

    it('POST /transactions answers 404 when the product does not exist', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/transactions')
        .send({
          ...validBody,
          items: [{ productId: MISSING_ID, quantity: 1 }],
        })
        .expect(404);

      expect(response.body.message).toBe(`Product ${MISSING_ID} not found`);
    });

    it('POST /transactions answers 409 when there is not enough stock', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/transactions')
        .send({
          ...validBody,
          items: [{ productId: product.id, quantity: 6 }],
        })
        .expect(409);

      expect(response.body.message).toBe(
        `Only 5 units left of product ${product.id}`,
      );
    });

    it('GET /transactions/:id returns the transaction', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/transactions/${existing.id}`)
        .expect(200);

      expect(response.body).toMatchObject({
        id: existing.id,
        status: 'APPROVED',
        total: 202900,
      });
    });

    it('GET /transactions/:id answers 404 when it does not exist', async () => {
      await request(app.getHttpServer())
        .get(`/api/v1/transactions/${MISSING_ID}`)
        .expect(404);
    });

    it('GET /transactions/:id answers 400 when the id is not a UUID', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/transactions/abc')
        .expect(400);
    });
  });

  describe('when the storage fails', () => {
    let app: INestApplication;

    beforeAll(async () => {
      app = await createApp({
        save: jest.fn().mockRejectedValue(new Error('db down')),
        update: jest.fn().mockRejectedValue(new Error('db down')),
        findById: jest.fn().mockRejectedValue(new Error('db down')),
      });
    });

    afterAll(async () => {
      await app.close();
    });

    it('POST /transactions answers 500 without leaking internal details', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/transactions')
        .send(validBody)
        .expect(500);

      expect(JSON.stringify(response.body)).not.toContain('db down');
    });

    it('GET /transactions/:id answers 500', async () => {
      await request(app.getHttpServer())
        .get(`/api/v1/transactions/${existing.id}`)
        .expect(500);
    });
  });
});

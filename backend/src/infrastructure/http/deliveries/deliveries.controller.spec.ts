import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { CustomerRepository } from '../../../application/ports/customer.repository';
import { DeliveryRepository } from '../../../application/ports/delivery.repository';
import { CreateDeliveryUseCase } from '../../../application/use-cases/create-delivery.use-case';
import {
  buildCustomer,
  InMemoryCustomerRepository,
} from '../../../application/use-cases/customer.test-helpers';
import {
  buildDelivery,
  InMemoryDeliveryRepository,
} from '../../../application/use-cases/delivery.test-helpers';
import { GetDeliveryByIdUseCase } from '../../../application/use-cases/get-delivery-by-id.use-case';
import { createTestApp } from '../utils/test-app.test-helpers';
import { DeliveriesController } from './deliveries.controller';

const NEW_ID = '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e';
const customer = buildCustomer();
const existing = buildDelivery({ customerId: customer.id });
const validBody = {
  customerId: customer.id,
  address: 'Carrera 7 # 32-16',
  city: 'Medellín',
  department: 'Antioquia',
};

const createApp = (
  deliveries: DeliveryRepository,
  customers: CustomerRepository,
): Promise<INestApplication> =>
  createTestApp({
    controllers: [DeliveriesController],
    providers: [
      {
        provide: CreateDeliveryUseCase,
        useValue: new CreateDeliveryUseCase(
          deliveries,
          customers,
          () => NEW_ID,
        ),
      },
      {
        provide: GetDeliveryByIdUseCase,
        useValue: new GetDeliveryByIdUseCase(deliveries),
      },
    ],
  });

describe('DeliveriesController', () => {
  describe('with a working storage', () => {
    let app: INestApplication;

    beforeEach(async () => {
      app = await createApp(
        new InMemoryDeliveryRepository([existing]),
        new InMemoryCustomerRepository([customer]),
      );
    });

    afterEach(async () => {
      await app.close();
    });

    it('POST /deliveries creates a delivery', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/deliveries')
        .send(validBody)
        .expect(201);

      expect(response.body).toEqual({
        id: NEW_ID,
        ...validBody,
        status: 'PENDING',
      });
    });

    it('POST /deliveries answers 400 when a rule is broken', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/deliveries')
        .send({ ...validBody, city: 'B' })
        .expect(400);

      expect(response.body.message).toBe(
        'city must have between 2 and 80 characters',
      );
    });

    it('POST /deliveries answers 400 when customerId is not a UUID', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/deliveries')
        .send({ ...validBody, customerId: '123' })
        .expect(400);
    });

    it('POST /deliveries answers 400 when it receives unknown fields', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/deliveries')
        .send({ ...validBody, status: 'DELIVERED' })
        .expect(400);
    });

    it('POST /deliveries answers 404 when the customer does not exist', async () => {
      const missingId = '00000000-0000-4000-8000-000000000000';

      const response = await request(app.getHttpServer())
        .post('/api/v1/deliveries')
        .send({ ...validBody, customerId: missingId })
        .expect(404);

      expect(response.body.message).toBe(`Customer ${missingId} not found`);
    });

    it('GET /deliveries/:id returns the delivery', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/deliveries/${existing.id}`)
        .expect(200);

      expect(response.body).toEqual(existing.toPrimitives());
    });

    it('GET /deliveries/:id answers 404 when the delivery does not exist', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/deliveries/00000000-0000-4000-8000-000000000000')
        .expect(404);
    });

    it('GET /deliveries/:id answers 400 when the id is not a UUID', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/deliveries/abc')
        .expect(400);
    });
  });

  describe('when the storage fails', () => {
    let app: INestApplication;

    beforeAll(async () => {
      const deliveries: DeliveryRepository = {
        save: jest.fn().mockRejectedValue(new Error('db down')),
        update: jest.fn(),
        findById: jest.fn().mockRejectedValue(new Error('db down')),
      };
      app = await createApp(
        deliveries,
        new InMemoryCustomerRepository([customer]),
      );
    });

    afterAll(async () => {
      await app.close();
    });

    it('POST /deliveries answers 500 without leaking internal details', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/deliveries')
        .send(validBody)
        .expect(500);

      expect(JSON.stringify(response.body)).not.toContain('db down');
    });

    it('GET /deliveries/:id answers 500', async () => {
      await request(app.getHttpServer())
        .get(`/api/v1/deliveries/${existing.id}`)
        .expect(500);
    });
  });
});

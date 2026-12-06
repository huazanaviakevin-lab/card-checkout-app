import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureApp } from '../../../app.setup';
import { CustomerRepository } from '../../../application/ports/customer.repository';
import { CreateCustomerUseCase } from '../../../application/use-cases/create-customer.use-case';
import {
  buildCustomer,
  InMemoryCustomerRepository,
} from '../../../application/use-cases/customer.test-helpers';
import { GetCustomerByIdUseCase } from '../../../application/use-cases/get-customer-by-id.use-case';
import { CustomersController } from './customers.controller';

const NEW_ID = '9f8e7d6c-5b4a-4c3d-8e2f-1a0b9c8d7e6f';
const existing = buildCustomer();
const validBody = {
  fullName: 'Carlos Pérez',
  email: 'Carlos.Perez@Example.com',
  phone: '+57 310 555 1234',
};

const createApp = async (
  repository: CustomerRepository,
): Promise<INestApplication> => {
  const moduleRef = await Test.createTestingModule({
    controllers: [CustomersController],
    providers: [
      {
        provide: CreateCustomerUseCase,
        useValue: new CreateCustomerUseCase(repository, () => NEW_ID),
      },
      {
        provide: GetCustomerByIdUseCase,
        useValue: new GetCustomerByIdUseCase(repository),
      },
    ],
  }).compile();

  const app = moduleRef.createNestApplication({ logger: false });
  configureApp(app, { corsOrigin: ['http://localhost:5173'] });
  await app.init();
  return app;
};

describe('CustomersController', () => {
  describe('with a working storage', () => {
    let app: INestApplication;

    beforeEach(async () => {
      app = await createApp(new InMemoryCustomerRepository([existing]));
    });

    afterEach(async () => {
      await app.close();
    });

    it('POST /customers creates a customer and returns its normalized data', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/customers')
        .send(validBody)
        .expect(201);

      expect(response.body).toEqual({
        id: NEW_ID,
        fullName: 'Carlos Pérez',
        email: 'carlos.perez@example.com',
        phone: '3105551234',
      });
    });

    it('POST /customers answers 400 when the email is not valid', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/customers')
        .send({ ...validBody, email: 'carlos' })
        .expect(400);

      expect(response.body.message).toBe('email is not valid');
    });

    it('POST /customers answers 400 when a field is missing', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/customers')
        .send({ fullName: 'Carlos Pérez', email: 'c@example.com' })
        .expect(400);
    });

    it('POST /customers answers 400 when it receives unknown fields', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/customers')
        .send({ ...validBody, isAdmin: true })
        .expect(400);
    });

    it('POST /customers accepts an email that was used in a previous purchase', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/customers')
        .send({ ...validBody, email: existing.email })
        .expect(201);

      expect(response.body.id).toBe(NEW_ID);
      expect(response.body.id).not.toBe(existing.id);
    });

    it('GET /customers/:id returns the customer with masked contact data', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/customers/${existing.id}`)
        .expect(200);

      expect(response.body).toEqual({
        id: existing.id,
        fullName: 'Ana María Gómez',
        email: 'an*******@example.com',
        phone: '******4567',
      });
    });

    it('GET /customers/:id answers 404 when the customer does not exist', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/customers/00000000-0000-4000-8000-000000000000')
        .expect(404);
    });

    it('GET /customers/:id answers 400 when the id is not a UUID', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/customers/123')
        .expect(400);
    });
  });

  describe('when the storage fails', () => {
    let app: INestApplication;

    beforeAll(async () => {
      const failing: CustomerRepository = {
        save: jest.fn().mockRejectedValue(new Error('db down')),
        findById: jest.fn().mockRejectedValue(new Error('db down')),
      };
      app = await createApp(failing);
    });

    afterAll(async () => {
      await app.close();
    });

    it('POST /customers answers 500 without leaking internal details', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/customers')
        .send(validBody)
        .expect(500);

      expect(JSON.stringify(response.body)).not.toContain('db down');
    });

    it('GET /customers/:id answers 500', async () => {
      await request(app.getHttpServer())
        .get(`/api/v1/customers/${existing.id}`)
        .expect(500);
    });
  });
});

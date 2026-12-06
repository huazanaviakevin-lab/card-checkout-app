import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { ProductRepository } from '../../../application/ports/product.repository';
import { GetProductByIdUseCase } from '../../../application/use-cases/get-product-by-id.use-case';
import { GetProductsUseCase } from '../../../application/use-cases/get-products.use-case';
import {
  buildProduct,
  InMemoryProductRepository,
} from '../../../application/use-cases/product.test-helpers';
import { configureApp } from '../../../app.setup';
import { ProductsController } from './products.controller';

const headphones = buildProduct();
const mouse = buildProduct({
  id: '0b9d6c1a-2e3f-4a5b-8c7d-6e5f4a3b2c1d',
  name: 'Mouse inalámbrico',
  stock: 0,
});

const createApp = async (
  repository: ProductRepository,
): Promise<INestApplication> => {
  const moduleRef = await Test.createTestingModule({
    controllers: [ProductsController],
    providers: [
      {
        provide: GetProductsUseCase,
        useValue: new GetProductsUseCase(repository),
      },
      {
        provide: GetProductByIdUseCase,
        useValue: new GetProductByIdUseCase(repository),
      },
    ],
  }).compile();

  const app = moduleRef.createNestApplication({ logger: false });
  configureApp(app, { corsOrigin: ['http://localhost:5173'] });
  await app.init();
  return app;
};

describe('ProductsController', () => {
  describe('with products in storage', () => {
    let app: INestApplication;

    beforeAll(async () => {
      app = await createApp(new InMemoryProductRepository([headphones, mouse]));
    });

    afterAll(async () => {
      await app.close();
    });

    it('GET /products lists every product with its stock', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/products')
        .expect(200);

      expect(response.body).toEqual([
        headphones.toPrimitives(),
        mouse.toPrimitives(),
      ]);
    });

    it('GET /products/:id returns one product', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/products/${headphones.id}`)
        .expect(200);

      expect(response.body).toEqual(headphones.toPrimitives());
    });

    it('GET /products/:id answers 404 when the product does not exist', async () => {
      const missingId = '00000000-0000-4000-8000-000000000000';

      const response = await request(app.getHttpServer())
        .get(`/api/v1/products/${missingId}`)
        .expect(404);

      expect(response.body.message).toBe(`Product ${missingId} not found`);
    });

    it('GET /products/:id answers 400 when the id is not a UUID', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/products/not-a-uuid')
        .expect(400);
    });
  });

  describe('when the storage fails', () => {
    let app: INestApplication;

    beforeAll(async () => {
      const failing: ProductRepository = {
        findAll: jest.fn().mockRejectedValue(new Error('db down')),
        findById: jest.fn().mockRejectedValue(new Error('db down')),
      };
      app = await createApp(failing);
    });

    afterAll(async () => {
      await app.close();
    });

    it('GET /products answers 500 without leaking internal details', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/products')
        .expect(500);

      expect(response.body.message).toBe('Could not load products');
      expect(JSON.stringify(response.body)).not.toContain('db down');
    });

    it('GET /products/:id answers 500', async () => {
      await request(app.getHttpServer())
        .get(`/api/v1/products/${headphones.id}`)
        .expect(500);
    });
  });
});

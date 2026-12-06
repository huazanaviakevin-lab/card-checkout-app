import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { ProductRepository } from '../../../application/ports/product.repository';
import { GetProductByIdUseCase } from '../../../application/use-cases/get-product-by-id.use-case';
import { GetProductImageUseCase } from '../../../application/use-cases/get-product-image.use-case';
import { GetProductsUseCase } from '../../../application/use-cases/get-products.use-case';
import {
  buildProduct,
  InMemoryProductRepository,
  PRODUCT_IMAGE,
} from '../../../application/use-cases/product.test-helpers';
import { createTestApp } from '../utils/test-app.test-helpers';
import { ProductsController } from './products.controller';

const headphones = buildProduct();
const mouse = buildProduct({
  id: '0b9d6c1a-2e3f-4a5b-8c7d-6e5f4a3b2c1d',
  name: 'Mouse inalámbrico',
  stock: 0,
});

const createApp = (repository: ProductRepository): Promise<INestApplication> =>
  createTestApp({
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
      {
        provide: GetProductImageUseCase,
        useValue: new GetProductImageUseCase(repository),
      },
    ],
  });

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

    it('GET /products/:id/image returns the stored image bytes', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/products/${headphones.id}/image`)
        .buffer(true)
        .parse((res, done) => {
          const chunks: Buffer[] = [];
          res.on('data', (chunk: Buffer) => chunks.push(chunk));
          res.on('end', () => done(null, Buffer.concat(chunks)));
        })
        .expect(200)
        .expect('Content-Type', 'image/webp')
        .expect('Cache-Control', 'public, max-age=86400')
        .expect('Cross-Origin-Resource-Policy', 'cross-origin');

      expect(response.body).toEqual(PRODUCT_IMAGE.content);
    });

    it('GET /products/:id/image answers 404 when the product does not exist', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/products/00000000-0000-4000-8000-000000000000/image')
        .expect(404);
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
        findImage: jest.fn().mockRejectedValue(new Error('db down')),
        decreaseStock: jest.fn(),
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

    it('GET /products/:id/image answers 500', async () => {
      await request(app.getHttpServer())
        .get(`/api/v1/products/${headphones.id}/image`)
        .expect(500);
    });
  });
});

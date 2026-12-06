import { Body, Controller, Get, INestApplication, Post } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { IsString } from 'class-validator';
import request from 'supertest';
import { configureApp } from './app.setup';

class EchoDto {
  @IsString()
  name: string;
}

@Controller('echo')
class EchoController {
  @Get()
  ping() {
    return { pong: true };
  }

  @Post()
  echo(@Body() body: EchoDto) {
    return body;
  }
}

const createApp = async (): Promise<INestApplication> => {
  const moduleRef = await Test.createTestingModule({
    controllers: [EchoController],
  }).compile();
  const app = moduleRef.createNestApplication();
  configureApp(app, { corsOrigin: ['http://localhost:5173'] });
  await app.init();
  return app;
};

describe('configureApp', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('serves routes under the /api/v1 prefix', async () => {
    await request(app.getHttpServer()).get('/api/v1/echo').expect(200);
    await request(app.getHttpServer()).get('/echo').expect(404);
  });

  it('adds security headers', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/echo');

    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['strict-transport-security']).toBeDefined();
    expect(response.headers['content-security-policy']).toBeDefined();
    expect(response.headers['x-powered-by']).toBeUndefined();
  });

  it('allows CORS only for the configured origin', async () => {
    const allowed = await request(app.getHttpServer())
      .get('/api/v1/echo')
      .set('Origin', 'http://localhost:5173');
    expect(allowed.headers['access-control-allow-origin']).toBe(
      'http://localhost:5173',
    );

    const blocked = await request(app.getHttpServer())
      .get('/api/v1/echo')
      .set('Origin', 'https://evil.example.com');
    expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('accepts a valid body', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/echo')
      .send({ name: 'Ana' })
      .expect(201, { name: 'Ana' });
  });

  it('rejects an invalid body', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/echo')
      .send({ name: 123 })
      .expect(400);
  });

  it('rejects properties that are not declared in the DTO', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/echo')
      .send({ name: 'Ana', isAdmin: true })
      .expect(400);
  });
});

import configuration, { buildConfig } from './configuration';

describe('buildConfig', () => {
  it('uses safe defaults when variables are missing', () => {
    const config = buildConfig({});

    expect(config.nodeEnv).toBe('development');
    expect(config.port).toBe(3000);
    expect(config.corsOrigin).toEqual(['http://localhost:5173']);
    expect(config.database).toEqual({
      host: 'localhost',
      port: 5432,
      user: '',
      password: '',
      name: '',
      ssl: false,
      logging: false,
      poolMax: 10,
    });
    expect(config.throttle).toEqual({ ttlMs: 60000, limit: 100 });
    expect(config.payment).toEqual({
      apiUrl: '',
      publicKey: '',
      privateKey: '',
      integrityKey: '',
      timeoutMs: 15000,
    });
    expect(config.fees).toEqual({ baseFee: 3000, deliveryFee: 10000 });
  });

  it('maps every environment variable', () => {
    const config = buildConfig({
      NODE_ENV: 'production',
      PORT: '8080',
      CORS_ORIGIN: 'https://a.example.com, https://b.example.com',
      DB_HOST: 'db',
      DB_PORT: '6543',
      DB_USER: 'user',
      DB_PASSWORD: 'secret',
      DB_NAME: 'shop',
      DB_SSL: 'true',
      DB_LOGGING: '1',
      DB_POOL_MAX: '2',
      THROTTLE_TTL_MS: '1000',
      THROTTLE_LIMIT: '5',
      PAYMENT_API_URL: 'https://sandbox.example.com/v1/',
      PAYMENT_PUBLIC_KEY: 'pub_test',
      PAYMENT_PRIVATE_KEY: 'prv_test',
      PAYMENT_INTEGRITY_KEY: 'integrity_test',
      PAYMENT_TIMEOUT_MS: '5000',
      CHECKOUT_BASE_FEE: '2500',
      CHECKOUT_DELIVERY_FEE: '8000',
    });

    expect(config.nodeEnv).toBe('production');
    expect(config.port).toBe(8080);
    expect(config.corsOrigin).toEqual([
      'https://a.example.com',
      'https://b.example.com',
    ]);
    expect(config.database).toEqual({
      host: 'db',
      port: 6543,
      user: 'user',
      password: 'secret',
      name: 'shop',
      ssl: true,
      logging: true,
      poolMax: 2,
    });
    expect(config.throttle).toEqual({ ttlMs: 1000, limit: 5 });
    expect(config.payment).toEqual({
      apiUrl: 'https://sandbox.example.com/v1',
      publicKey: 'pub_test',
      privateKey: 'prv_test',
      integrityKey: 'integrity_test',
      timeoutMs: 5000,
    });
    expect(config.fees).toEqual({ baseFee: 2500, deliveryFee: 8000 });
  });

  it('falls back to defaults for non-numeric values', () => {
    const config = buildConfig({ PORT: 'abc', DB_PORT: '' });
    expect(config.port).toBe(3000);
    expect(config.database.port).toBe(5432);
  });

  it('reads process.env through the default export', () => {
    const previous = process.env.DB_NAME;
    process.env.DB_NAME = 'from-process-env';
    try {
      expect(configuration().database.name).toBe('from-process-env');
    } finally {
      process.env.DB_NAME = previous;
    }
  });
});

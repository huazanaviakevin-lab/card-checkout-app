import { envValidationSchema } from './env.validation';

const validEnv = {
  DB_HOST: 'localhost',
  DB_USER: 'postgres',
  DB_PASSWORD: 'postgres',
  DB_NAME: 'checkout',
  PAYMENT_API_URL: 'https://sandbox.example.com/v1',
  PAYMENT_PUBLIC_KEY: 'pub_test',
  PAYMENT_PRIVATE_KEY: 'prv_test',
  PAYMENT_INTEGRITY_KEY: 'integrity_test',
};

describe('envValidationSchema', () => {
  it('accepts the minimum required variables and fills defaults', () => {
    const { error, value } = envValidationSchema.validate(validEnv);

    expect(error).toBeUndefined();
    expect(value).toMatchObject({
      NODE_ENV: 'development',
      PORT: 3000,
      DB_PORT: 5432,
      DB_SSL: false,
      DB_POOL_MAX: 10,
      PAYMENT_TIMEOUT_MS: 15000,
      CHECKOUT_BASE_FEE: 3000,
      CHECKOUT_DELIVERY_FEE: 10000,
    });
  });

  it.each([
    'DB_HOST',
    'DB_USER',
    'DB_PASSWORD',
    'DB_NAME',
    'PAYMENT_API_URL',
    'PAYMENT_PUBLIC_KEY',
    'PAYMENT_PRIVATE_KEY',
    'PAYMENT_INTEGRITY_KEY',
  ])('rejects a missing %s', (key) => {
    const env: Record<string, string> = { ...validEnv };
    delete env[key];
    const { error } = envValidationSchema.validate(env);
    expect(error?.message).toContain(key);
  });

  it('rejects an unknown NODE_ENV', () => {
    const { error } = envValidationSchema.validate({
      ...validEnv,
      NODE_ENV: 'staging',
    });
    expect(error?.message).toContain('NODE_ENV');
  });

  it('rejects an invalid port', () => {
    const { error } = envValidationSchema.validate({
      ...validEnv,
      PORT: '99999',
    });
    expect(error?.message).toContain('PORT');
  });

  it('rejects a payment API URL without https', () => {
    const { error } = envValidationSchema.validate({
      ...validEnv,
      PAYMENT_API_URL: 'http://sandbox.example.com/v1',
    });
    expect(error?.message).toContain('PAYMENT_API_URL');
  });

  it('rejects a negative fee', () => {
    const { error } = envValidationSchema.validate({
      ...validEnv,
      CHECKOUT_BASE_FEE: '-1',
    });
    expect(error?.message).toContain('CHECKOUT_BASE_FEE');
  });
});

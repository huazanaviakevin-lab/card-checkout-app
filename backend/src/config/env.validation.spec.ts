import { envValidationSchema } from './env.validation';

const validEnv = {
  DB_HOST: 'localhost',
  DB_USER: 'postgres',
  DB_PASSWORD: 'postgres',
  DB_NAME: 'checkout',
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
    });
  });

  it.each(['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'])(
    'rejects a missing %s',
    (key) => {
      const env: Record<string, string> = { ...validEnv };
      delete env[key];
      const { error } = envValidationSchema.validate(env);
      expect(error?.message).toContain(key);
    },
  );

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
});

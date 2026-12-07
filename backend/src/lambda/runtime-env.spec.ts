import { GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';
import { GetParametersByPathCommand } from '@aws-sdk/client-ssm';
import {
  awsRuntimeEnvDeps,
  loadRuntimeEnv,
  ParametersReader,
  SecretsReader,
} from './runtime-env';

const DB_SECRET = {
  host: 'db.example.com',
  port: 5432,
  username: 'checkout',
  password: 'db-password',
  dbname: 'checkout',
  engine: 'postgres',
};

const PATH = '/card-checkout/payment/';

const secretsWith = (secret: unknown): SecretsReader => ({
  send: jest.fn().mockResolvedValue({
    SecretString: secret === undefined ? undefined : JSON.stringify(secret),
  }),
});

const parametersWith = (
  ...pages: { Name?: string; Value?: string }[][]
): ParametersReader => {
  const send = jest.fn();
  pages.forEach((Parameters, index) =>
    send.mockResolvedValueOnce({
      Parameters,
      NextToken: index < pages.length - 1 ? `page-${index + 1}` : undefined,
    }),
  );
  return { send };
};

const baseEnv = () => ({
  DB_SECRET_ARN: 'arn:aws:secretsmanager:us-east-1:123:secret:db',
  PAYMENT_PARAMETERS_PATH: PATH,
});

describe('loadRuntimeEnv', () => {
  it('copies the database secret and the payment keys into the env', async () => {
    const env: Record<string, string | undefined> = baseEnv();
    const secrets = secretsWith(DB_SECRET);
    const parameters = parametersWith(
      [
        { Name: `${PATH}api-url`, Value: 'https://sandbox.example.com/v1' },
        { Name: `${PATH}public-key`, Value: 'pub_test' },
      ],
      [
        { Name: `${PATH}private-key`, Value: 'prv_test' },
        { Name: `${PATH}integrity-key`, Value: 'integrity_test' },
      ],
    );

    await loadRuntimeEnv(env, { secrets, parameters });

    expect(env).toMatchObject({
      DB_HOST: 'db.example.com',
      DB_PORT: '5432',
      DB_USER: 'checkout',
      DB_PASSWORD: 'db-password',
      DB_NAME: 'checkout',
      PAYMENT_API_URL: 'https://sandbox.example.com/v1',
      PAYMENT_PUBLIC_KEY: 'pub_test',
      PAYMENT_PRIVATE_KEY: 'prv_test',
      PAYMENT_INTEGRITY_KEY: 'integrity_test',
    });
  });

  it('reads the secret by ARN and decrypts every page of parameters', async () => {
    const secretSend = jest
      .fn()
      .mockResolvedValue({ SecretString: JSON.stringify(DB_SECRET) });
    const parameterSend = jest
      .fn()
      .mockResolvedValueOnce({ Parameters: [], NextToken: 'page-1' })
      .mockResolvedValueOnce({ Parameters: [] });

    await loadRuntimeEnv(baseEnv(), {
      secrets: { send: secretSend },
      parameters: { send: parameterSend },
    });

    const [[secretCall]] = secretSend.mock.calls as [[GetSecretValueCommand]];
    expect(secretCall.input).toEqual({ SecretId: baseEnv().DB_SECRET_ARN });
    const calls = parameterSend.mock.calls as [GetParametersByPathCommand][];
    expect(calls.map(([command]) => command.input)).toEqual([
      { Path: PATH, WithDecryption: true, NextToken: undefined },
      { Path: PATH, WithDecryption: true, NextToken: 'page-1' },
    ]);
  });

  it('ignores unknown or empty parameters and missing secret fields', async () => {
    const env: Record<string, string | undefined> = {
      ...baseEnv(),
      DB_PORT: '6543',
    };
    const parameters = parametersWith([
      { Name: `${PATH}unrelated`, Value: 'x' },
      { Name: `${PATH}public-key`, Value: '' },
      { Value: 'no-name' },
    ]);
    const send = jest.fn().mockResolvedValue({});

    await loadRuntimeEnv(env, { secrets: { send }, parameters });

    expect(env.DB_PORT).toBe('6543');
    expect(env.DB_HOST).toBeUndefined();
    expect(env.PAYMENT_PUBLIC_KEY).toBeUndefined();
    expect(Object.keys(env)).not.toContain('unrelated');
  });

  it('treats a page without parameters as empty', async () => {
    const env: Record<string, string | undefined> = baseEnv();
    const parameters: ParametersReader = {
      send: jest.fn().mockResolvedValue({}),
    };

    await loadRuntimeEnv(env, { secrets: secretsWith(DB_SECRET), parameters });

    expect(env.PAYMENT_API_URL).toBeUndefined();
  });

  it.each(['DB_SECRET_ARN', 'PAYMENT_PARAMETERS_PATH'] as const)(
    'fails when %s is missing',
    async (name) => {
      const env: Record<string, string | undefined> = baseEnv();
      delete env[name];

      await expect(
        loadRuntimeEnv(env, {
          secrets: secretsWith(DB_SECRET),
          parameters: parametersWith([]),
        }),
      ).rejects.toThrow('DB_SECRET_ARN and PAYMENT_PARAMETERS_PATH');
    },
  );

  it('builds the real AWS clients', () => {
    const deps = awsRuntimeEnvDeps();

    expect(typeof deps.secrets.send).toBe('function');
    expect(typeof deps.parameters.send).toBe('function');
  });
});

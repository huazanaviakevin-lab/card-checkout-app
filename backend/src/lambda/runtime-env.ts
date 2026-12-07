import {
  GetSecretValueCommand,
  SecretsManagerClient,
} from '@aws-sdk/client-secrets-manager';
import { GetParametersByPathCommand, SSMClient } from '@aws-sdk/client-ssm';

type Env = Record<string, string | undefined>;

/** Only the parts of the AWS clients that are used, so tests can fake them. */
export interface SecretsReader {
  send(command: GetSecretValueCommand): Promise<{ SecretString?: string }>;
}
export interface ParametersReader {
  send(command: GetParametersByPathCommand): Promise<{
    Parameters?: { Name?: string; Value?: string }[];
    NextToken?: string;
  }>;
}

export interface RuntimeEnvDeps {
  secrets: SecretsReader;
  parameters: ParametersReader;
}

/** SSM parameter name (last segment) → environment variable. */
const PAYMENT_PARAMETERS: Record<string, string> = {
  'api-url': 'PAYMENT_API_URL',
  'public-key': 'PAYMENT_PUBLIC_KEY',
  'private-key': 'PAYMENT_PRIVATE_KEY',
  'integrity-key': 'PAYMENT_INTEGRITY_KEY',
};

interface DatabaseSecret {
  host?: string;
  port?: number;
  username?: string;
  password?: string;
  dbname?: string;
}

const readDatabaseSecret = async (
  secrets: SecretsReader,
  secretId: string,
): Promise<Env> => {
  const { SecretString } = await secrets.send(
    new GetSecretValueCommand({ SecretId: secretId }),
  );
  const secret = JSON.parse(SecretString ?? '{}') as DatabaseSecret;
  return {
    DB_HOST: secret.host,
    DB_PORT: secret.port === undefined ? undefined : String(secret.port),
    DB_USER: secret.username,
    DB_PASSWORD: secret.password,
    DB_NAME: secret.dbname,
  };
};

const readPaymentParameters = async (
  parameters: ParametersReader,
  path: string,
): Promise<Env> => {
  const values: Env = {};
  let nextToken: string | undefined;
  do {
    const page = await parameters.send(
      new GetParametersByPathCommand({
        Path: path,
        WithDecryption: true,
        NextToken: nextToken,
      }),
    );
    for (const { Name, Value } of page.Parameters ?? []) {
      const variable = PAYMENT_PARAMETERS[Name?.split('/').pop() ?? ''];
      if (variable && Value) values[variable] = Value;
    }
    nextToken = page.NextToken;
  } while (nextToken);
  return values;
};

/**
 * On Lambda the secrets are not in environment variables: the database
 * credentials live in Secrets Manager and the payment keys in SSM Parameter
 * Store (SecureString). They are read once per cold start and copied into
 * `env`, so the rest of the app reads its configuration as it does locally.
 */
export const loadRuntimeEnv = async (
  env: Env,
  deps: RuntimeEnvDeps,
): Promise<void> => {
  const secretId = env.DB_SECRET_ARN;
  const paymentPath = env.PAYMENT_PARAMETERS_PATH;
  if (!secretId || !paymentPath) {
    throw new Error('DB_SECRET_ARN and PAYMENT_PARAMETERS_PATH are required');
  }

  const [database, payment] = await Promise.all([
    readDatabaseSecret(deps.secrets, secretId),
    readPaymentParameters(deps.parameters, paymentPath),
  ]);
  for (const [name, value] of Object.entries({ ...database, ...payment })) {
    if (value !== undefined) env[name] = value;
  }
};

export const awsRuntimeEnvDeps = (): RuntimeEnvDeps => ({
  secrets: new SecretsManagerClient({}),
  parameters: new SSMClient({}),
});

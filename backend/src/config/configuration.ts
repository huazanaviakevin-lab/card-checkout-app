export interface DatabaseConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  name: string;
  ssl: boolean;
  logging: boolean;
  /** Connections per app instance; keep it low on Lambda. */
  poolMax: number;
}

export interface PaymentConfig {
  apiUrl: string;
  publicKey: string;
  privateKey: string;
  integrityKey: string;
  timeoutMs: number;
}

export interface FeesConfig {
  baseFee: number;
  deliveryFee: number;
}

export interface AppConfig {
  nodeEnv: string;
  port: number;
  corsOrigin: string[];
  database: DatabaseConfig;
  throttle: { ttlMs: number; limit: number };
  payment: PaymentConfig;
  fees: FeesConfig;
}

type Env = Record<string, string | undefined>;

const toBool = (value: string | undefined): boolean =>
  value === 'true' || value === '1';

const toInt = (value: string | undefined, fallback: number): number => {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

/** Maps raw environment variables into a typed configuration object. */
export const buildConfig = (env: Env = process.env): AppConfig => ({
  nodeEnv: env.NODE_ENV ?? 'development',
  port: toInt(env.PORT, 3000),
  corsOrigin: (env.CORS_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  database: {
    host: env.DB_HOST ?? 'localhost',
    port: toInt(env.DB_PORT, 5432),
    user: env.DB_USER ?? '',
    password: env.DB_PASSWORD ?? '',
    name: env.DB_NAME ?? '',
    ssl: toBool(env.DB_SSL),
    logging: toBool(env.DB_LOGGING),
    poolMax: toInt(env.DB_POOL_MAX, 10),
  },
  throttle: {
    ttlMs: toInt(env.THROTTLE_TTL_MS, 60000),
    limit: toInt(env.THROTTLE_LIMIT, 100),
  },
  payment: {
    apiUrl: (env.PAYMENT_API_URL ?? '').replace(/\/+$/, ''),
    publicKey: env.PAYMENT_PUBLIC_KEY ?? '',
    privateKey: env.PAYMENT_PRIVATE_KEY ?? '',
    integrityKey: env.PAYMENT_INTEGRITY_KEY ?? '',
    timeoutMs: toInt(env.PAYMENT_TIMEOUT_MS, 15000),
  },
  fees: {
    baseFee: toInt(env.CHECKOUT_BASE_FEE, 3000),
    deliveryFee: toInt(env.CHECKOUT_DELIVERY_FEE, 10000),
  },
});

export default (): AppConfig => buildConfig();

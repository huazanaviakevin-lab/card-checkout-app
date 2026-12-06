export interface DatabaseConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  name: string;
  ssl: boolean;
  logging: boolean;
}

export interface AppConfig {
  nodeEnv: string;
  port: number;
  corsOrigin: string[];
  database: DatabaseConfig;
  throttle: { ttlMs: number; limit: number };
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
  },
  throttle: {
    ttlMs: toInt(env.THROTTLE_TTL_MS, 60000),
    limit: toInt(env.THROTTLE_LIMIT, 100),
  },
});

export default (): AppConfig => buildConfig();

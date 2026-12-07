import Joi from 'joi';
export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'test', 'production')
    .default('development'),
  PORT: Joi.number().port().default(3000),
  CORS_ORIGIN: Joi.string().default('http://localhost:5173'),

  DB_HOST: Joi.string().required(),
  DB_PORT: Joi.number().port().default(5432),
  DB_USER: Joi.string().required(),
  DB_PASSWORD: Joi.string().required(),
  DB_NAME: Joi.string().required(),
  DB_SSL: Joi.boolean().default(false),
  DB_LOGGING: Joi.boolean().default(false),
  DB_POOL_MAX: Joi.number().integer().min(1).max(50).default(10),

  THROTTLE_TTL_MS: Joi.number().integer().min(1).default(60000),
  THROTTLE_LIMIT: Joi.number().integer().min(1).default(100),

  PAYMENT_API_URL: Joi.string()
    .uri({ scheme: ['https'] })
    .required(),
  PAYMENT_PUBLIC_KEY: Joi.string().required(),
  PAYMENT_PRIVATE_KEY: Joi.string().required(),
  PAYMENT_INTEGRITY_KEY: Joi.string().required(),
  PAYMENT_TIMEOUT_MS: Joi.number().integer().min(1000).default(15000),

  CHECKOUT_BASE_FEE: Joi.number().integer().min(0).default(3000),
  CHECKOUT_DELIVERY_FEE: Joi.number().integer().min(0).default(10000),
});

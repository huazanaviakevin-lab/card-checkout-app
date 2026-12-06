import { join } from 'path';
import { DataSourceOptions } from 'typeorm';
import { DatabaseConfig } from '../../config/configuration';

/**
 * Single source of truth for the TypeORM connection.
 * Used by the Nest app (DatabaseModule) and by the migrations CLI (data-source.ts).
 */
export const buildTypeOrmOptions = (db: DatabaseConfig): DataSourceOptions => ({
  type: 'postgres',
  host: db.host,
  port: db.port,
  username: db.user,
  password: db.password,
  database: db.name,
  ssl: db.ssl ? { rejectUnauthorized: false } : false,
  logging: db.logging,
  entities: [join(__dirname, 'entities', '*.orm-entity.{ts,js}')],
  migrations: [join(__dirname, 'migrations', '*.{ts,js}')],
  synchronize: false,
});

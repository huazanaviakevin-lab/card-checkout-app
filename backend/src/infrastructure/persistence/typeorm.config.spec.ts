import { DataSourceOptions } from 'typeorm';
import { DatabaseConfig } from '../../config/configuration';
import { buildTypeOrmOptions } from './typeorm.config';

type PostgresConnectionOptions = Extract<
  DataSourceOptions,
  { type: 'postgres' }
>;

const db: DatabaseConfig = {
  host: 'localhost',
  port: 5432,
  user: 'postgres',
  password: 'postgres',
  name: 'checkout',
  ssl: false,
  logging: false,
  poolMax: 10,
};

describe('buildTypeOrmOptions', () => {
  it('builds a Postgres connection that never auto-syncs the schema', () => {
    const options = buildTypeOrmOptions(db) as PostgresConnectionOptions;

    expect(options).toMatchObject({
      type: 'postgres',
      host: 'localhost',
      port: 5432,
      username: 'postgres',
      password: 'postgres',
      database: 'checkout',
      ssl: false,
      logging: false,
      synchronize: false,
      extra: { max: 10 },
    });
  });

  it('loads entities and migrations from the persistence folder', () => {
    const options = buildTypeOrmOptions(db);
    const entities = options.entities as string[];
    const migrations = options.migrations as string[];

    expect(entities[0]).toMatch(/entities[\\/]\*\.orm-entity\.\{ts,js\}$/);
    expect(migrations[0]).toMatch(/migrations[\\/]\*\.\{ts,js\}$/);
  });

  it('enables SSL and verifies the server certificate when required', () => {
    const options = buildTypeOrmOptions({
      ...db,
      ssl: true,
    }) as PostgresConnectionOptions;
    expect(options.ssl).toEqual({ rejectUnauthorized: true });
  });
});

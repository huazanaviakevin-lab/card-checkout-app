import 'dotenv/config';
import { DataSource } from 'typeorm';
import { buildConfig } from '../../config/configuration';
import { buildTypeOrmOptions } from './typeorm.config';

/** DataSource used by the TypeORM CLI to generate and run migrations. */
export default new DataSource(buildTypeOrmOptions(buildConfig().database));

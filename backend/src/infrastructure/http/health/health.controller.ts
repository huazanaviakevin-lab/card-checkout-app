import {
  Controller,
  Get,
  HttpStatus,
  ServiceUnavailableException,
} from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { DatabaseHealthIndicator } from '../../persistence/database.health';

export interface HealthResponse {
  status: 'ok';
  database: 'up';
  timestamp: string;
}

@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(private readonly database: DatabaseHealthIndicator) {}

  @Get()
  async check(): Promise<HealthResponse> {
    const database = await this.database.check();
    if (database === 'down') {
      throw new ServiceUnavailableException({
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        status: 'error',
        database,
      });
    }
    return { status: 'ok', database, timestamp: new Date().toISOString() };
  }
}

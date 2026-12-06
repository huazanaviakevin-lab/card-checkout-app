import { ServiceUnavailableException } from '@nestjs/common';
import { DatabaseHealthIndicator } from '../../persistence/database.health';
import { HealthController } from './health.controller';

const buildController = (status: 'up' | 'down') =>
  new HealthController({
    check: jest.fn().mockResolvedValue(status),
  } as unknown as DatabaseHealthIndicator);

describe('HealthController', () => {
  it('returns ok when the database is up', async () => {
    const response = await buildController('up').check();

    expect(response.status).toBe('ok');
    expect(response.database).toBe('up');
    expect(new Date(response.timestamp).toString()).not.toBe('Invalid Date');
  });

  it('returns 503 when the database is down', async () => {
    await expect(buildController('down').check()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});

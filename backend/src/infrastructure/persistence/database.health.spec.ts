import { DataSource } from 'typeorm';
import { DatabaseHealthIndicator } from './database.health';

const buildDataSource = (
  isInitialized: boolean,
  query: jest.Mock = jest.fn().mockResolvedValue([{ '?column?': 1 }]),
) => ({ isInitialized, query }) as unknown as DataSource;

describe('DatabaseHealthIndicator', () => {
  it('reports up when the database answers', async () => {
    const query = jest.fn().mockResolvedValue([]);
    const indicator = new DatabaseHealthIndicator(buildDataSource(true, query));

    await expect(indicator.check()).resolves.toBe('up');
    expect(query).toHaveBeenCalledWith('SELECT 1');
  });

  it('reports down when the connection is not initialized', async () => {
    const query = jest.fn();
    const indicator = new DatabaseHealthIndicator(
      buildDataSource(false, query),
    );

    await expect(indicator.check()).resolves.toBe('down');
    expect(query).not.toHaveBeenCalled();
  });

  it('reports down when the query fails', async () => {
    const query = jest.fn().mockRejectedValue(new Error('connection lost'));
    const indicator = new DatabaseHealthIndicator(buildDataSource(true, query));

    await expect(indicator.check()).resolves.toBe('down');
  });
});

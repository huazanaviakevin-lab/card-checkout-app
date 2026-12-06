import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

export type ComponentStatus = 'up' | 'down';

/** Checks that the database connection is alive. */
@Injectable()
export class DatabaseHealthIndicator {
  constructor(private readonly dataSource: DataSource) {}

  async check(): Promise<ComponentStatus> {
    if (!this.dataSource.isInitialized) {
      return 'down';
    }
    try {
      await this.dataSource.query('SELECT 1');
      return 'up';
    } catch {
      return 'down';
    }
  }
}

import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../persistence/database.module';
import { HealthController } from './health.controller';

@Module({
  imports: [DatabaseModule],
  controllers: [HealthController],
})
export class HealthModule {}

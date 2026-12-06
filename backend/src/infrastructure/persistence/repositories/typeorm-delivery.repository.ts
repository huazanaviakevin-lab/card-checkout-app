import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DeliveryRepository } from '../../../application/ports/delivery.repository';
import { Delivery } from '../../../domain/delivery/delivery';
import { DeliveryOrmEntity } from '../entities/delivery.orm-entity';
import { toDeliveryRow, toDomainDelivery } from './delivery.mapper';

@Injectable()
export class TypeOrmDeliveryRepository implements DeliveryRepository {
  constructor(
    @InjectRepository(DeliveryOrmEntity)
    private readonly repository: Repository<DeliveryOrmEntity>,
  ) {}

  async save(delivery: Delivery): Promise<void> {
    await this.repository.insert(toDeliveryRow(delivery));
  }

  async update(delivery: Delivery): Promise<void> {
    await this.repository.update(
      { id: delivery.id },
      { status: delivery.status },
    );
  }

  async findById(id: string): Promise<Delivery | null> {
    const row = await this.repository.findOneBy({ id });
    return row ? toDomainDelivery(row) : null;
  }
}

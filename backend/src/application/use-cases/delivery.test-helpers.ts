import { Delivery, DeliveryProps } from '../../domain/delivery/delivery';
import { DeliveryRepository } from '../ports/delivery.repository';

export const buildDelivery = (
  overrides: Partial<DeliveryProps> = {},
): Delivery =>
  Delivery.create({
    id: '7c6b5a4f-3e2d-4c1b-9a0f-8e7d6c5b4a3f',
    customerId: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
    address: 'Calle 26 # 68-35, Apto 501',
    city: 'Bogotá',
    department: 'Cundinamarca',
    ...overrides,
  }).unwrapOr(undefined as never);

export class InMemoryDeliveryRepository implements DeliveryRepository {
  constructor(readonly items: Delivery[] = []) {}

  save(delivery: Delivery): Promise<void> {
    this.items.push(delivery);
    return Promise.resolve();
  }

  update(delivery: Delivery): Promise<void> {
    const index = this.items.findIndex((d) => d.id === delivery.id);
    this.items[index] = delivery;
    return Promise.resolve();
  }

  findById(id: string): Promise<Delivery | null> {
    return Promise.resolve(this.items.find((d) => d.id === id) ?? null);
  }
}

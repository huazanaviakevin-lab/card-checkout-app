import { Delivery } from '../../domain/delivery/delivery';

export const DELIVERY_REPOSITORY = Symbol('DELIVERY_REPOSITORY');

export interface DeliveryRepository {
  save(delivery: Delivery): Promise<void>;
  update(delivery: Delivery): Promise<void>;
  findById(id: string): Promise<Delivery | null>;
}

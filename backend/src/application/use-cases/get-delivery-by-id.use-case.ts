import { Delivery } from '../../domain/delivery/delivery';
import {
  DeliveryError,
  deliveryNotFound,
  deliveryRepositoryError,
} from '../../domain/delivery/delivery.errors';
import { AsyncResult, err, fromPromise, ok } from '../../shared/result';
import { DeliveryRepository } from '../ports/delivery.repository';

export class GetDeliveryByIdUseCase {
  constructor(private readonly deliveries: DeliveryRepository) {}

  async execute(id: string): AsyncResult<Delivery, DeliveryError> {
    const found = await fromPromise(
      this.deliveries.findById(id),
      deliveryRepositoryError,
    );
    return found.andThen((delivery) =>
      delivery ? ok(delivery) : err(deliveryNotFound(id)),
    );
  }
}

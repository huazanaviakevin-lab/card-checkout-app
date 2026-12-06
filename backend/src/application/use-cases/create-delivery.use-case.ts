import { randomUUID } from 'crypto';
import { Delivery } from '../../domain/delivery/delivery';
import {
  deliveryCustomerNotFound,
  DeliveryError,
  deliveryRepositoryError,
} from '../../domain/delivery/delivery.errors';
import {
  andThenAsync,
  AsyncResult,
  err,
  fromPromise,
  ok,
} from '../../shared/result';
import { CustomerRepository } from '../ports/customer.repository';
import { DeliveryRepository } from '../ports/delivery.repository';

export interface CreateDeliveryInput {
  customerId: string;
  address: string;
  city: string;
  department: string;
}

export class CreateDeliveryUseCase {
  constructor(
    private readonly deliveries: DeliveryRepository,
    private readonly customers: CustomerRepository,
    private readonly generateId: () => string = randomUUID,
  ) {}

  execute(input: CreateDeliveryInput): AsyncResult<Delivery, DeliveryError> {
    const delivery = Delivery.create({
      id: this.generateId(),
      ...input,
    });

    return andThenAsync(
      andThenAsync(delivery, (valid) => this.ensureCustomerExists(valid)),
      (valid) => this.save(valid),
    );
  }

  private async ensureCustomerExists(
    delivery: Delivery,
  ): AsyncResult<Delivery, DeliveryError> {
    const found = await fromPromise(
      this.customers.findById(delivery.customerId),
      deliveryRepositoryError,
    );
    return found.andThen((customer) =>
      customer
        ? ok(delivery)
        : err(deliveryCustomerNotFound(delivery.customerId)),
    );
  }

  private async save(delivery: Delivery): AsyncResult<Delivery, DeliveryError> {
    const saved = await fromPromise(
      this.deliveries.save(delivery),
      deliveryRepositoryError,
    );
    return saved.map(() => delivery);
  }
}

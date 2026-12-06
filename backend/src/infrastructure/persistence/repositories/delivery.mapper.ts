import { Delivery } from '../../../domain/delivery/delivery';
import { DeliveryOrmEntity } from '../entities/delivery.orm-entity';

export const toDomainDelivery = (row: DeliveryOrmEntity): Delivery =>
  Delivery.create({
    id: row.id,
    customerId: row.customerId,
    address: row.address,
    city: row.city,
    department: row.department,
    status: row.status,
  }).match({
    ok: (delivery) => delivery,
    err: (error) => {
      throw new Error(
        `Invalid delivery row ${row.id}: ${JSON.stringify(error)}`,
      );
    },
  });

export const toDeliveryRow = (
  delivery: Delivery,
): Partial<DeliveryOrmEntity> => ({
  id: delivery.id,
  customerId: delivery.customerId,
  address: delivery.address,
  city: delivery.city,
  department: delivery.department,
  status: delivery.status,
});

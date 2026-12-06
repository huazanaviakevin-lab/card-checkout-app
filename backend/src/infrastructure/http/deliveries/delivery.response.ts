import { Delivery, DeliveryStatus } from '../../../domain/delivery/delivery';

export class DeliveryResponse {
  id: string;
  customerId: string;
  address: string;
  city: string;
  department: string;
  status: DeliveryStatus;
}

export const toDeliveryResponse = (delivery: Delivery): DeliveryResponse => ({
  id: delivery.id,
  customerId: delivery.customerId,
  address: delivery.address,
  city: delivery.city,
  department: delivery.department,
  status: delivery.status,
});

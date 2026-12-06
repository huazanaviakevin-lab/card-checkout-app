import { Delivery } from '../../../domain/delivery/delivery';

export interface DeliveryResponse {
  id: string;
  customerId: string;
  address: string;
  city: string;
  department: string;
  status: string;
}

export const toDeliveryResponse = (delivery: Delivery): DeliveryResponse => ({
  id: delivery.id,
  customerId: delivery.customerId,
  address: delivery.address,
  city: delivery.city,
  department: delivery.department,
  status: delivery.status,
});

import { Customer } from '../../../domain/customer/customer';
import { maskEmail, maskPhone } from '../../../shared/utils/mask';

export interface CustomerResponse {
  id: string;
  fullName: string;
  email: string;
  phone: string;
}

/** Full data: only returned to whoever just sent it (POST). */
export const toCustomerResponse = (customer: Customer): CustomerResponse => ({
  id: customer.id,
  fullName: customer.fullName,
  email: customer.email,
  phone: customer.phone,
});

/** Masked contact data: returned when the customer is looked up (GET). */
export const toMaskedCustomerResponse = (
  customer: Customer,
): CustomerResponse => ({
  id: customer.id,
  fullName: customer.fullName,
  email: maskEmail(customer.email),
  phone: maskPhone(customer.phone),
});

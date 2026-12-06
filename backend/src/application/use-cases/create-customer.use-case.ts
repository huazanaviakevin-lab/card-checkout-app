import { randomUUID } from 'crypto';
import { Customer } from '../../domain/customer/customer';
import {
  CustomerError,
  customerRepositoryError,
} from '../../domain/customer/customer.errors';
import { andThenAsync, AsyncResult, fromEffect } from '../../shared/result';
import { CustomerRepository } from '../ports/customer.repository';

export interface CreateCustomerInput {
  fullName: string;
  email: string;
  phone: string;
}
export class CreateCustomerUseCase {
  constructor(
    private readonly customers: CustomerRepository,
    private readonly generateId: () => string = randomUUID,
  ) {}

  execute(input: CreateCustomerInput): AsyncResult<Customer, CustomerError> {
    const customer = Customer.create({ id: this.generateId(), ...input });
    return andThenAsync(customer, (valid) => this.save(valid));
  }

  private save(customer: Customer): AsyncResult<Customer, CustomerError> {
    return fromEffect(
      this.customers.save(customer),
      customer,
      customerRepositoryError,
    );
  }
}

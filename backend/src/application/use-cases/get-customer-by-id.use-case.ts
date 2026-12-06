import { Customer } from '../../domain/customer/customer';
import {
  CustomerError,
  customerNotFound,
  customerRepositoryError,
} from '../../domain/customer/customer.errors';
import { AsyncResult, err, fromPromise, ok } from '../../shared/result';
import { CustomerRepository } from '../ports/customer.repository';

/** Finds one customer by id. Fails with CUSTOMER_NOT_FOUND if it does not exist. */
export class GetCustomerByIdUseCase {
  constructor(private readonly customers: CustomerRepository) {}

  async execute(id: string): AsyncResult<Customer, CustomerError> {
    const found = await fromPromise(
      this.customers.findById(id),
      customerRepositoryError,
    );
    return found.andThen((customer) =>
      customer ? ok(customer) : err(customerNotFound(id)),
    );
  }
}

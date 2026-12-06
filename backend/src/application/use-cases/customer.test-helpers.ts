import { Customer, CustomerProps } from '../../domain/customer/customer';
import { CustomerRepository } from '../ports/customer.repository';

export const buildCustomer = (
  overrides: Partial<CustomerProps> = {},
): Customer =>
  Customer.create({
    id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
    fullName: 'Ana María Gómez',
    email: 'ana.gomez@example.com',
    phone: '3001234567',
    ...overrides,
  }).unwrapOr(undefined as never);

export class InMemoryCustomerRepository implements CustomerRepository {
  constructor(readonly items: Customer[] = []) {}

  save(customer: Customer): Promise<void> {
    this.items.push(customer);
    return Promise.resolve();
  }

  findById(id: string): Promise<Customer | null> {
    return Promise.resolve(this.items.find((c) => c.id === id) ?? null);
  }
}

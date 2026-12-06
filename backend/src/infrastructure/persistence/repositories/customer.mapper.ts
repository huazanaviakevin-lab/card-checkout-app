import { Customer } from '../../../domain/customer/customer';
import { CustomerOrmEntity } from '../entities/customer.orm-entity';

/** Converts a database row into a domain Customer. */
export const toDomainCustomer = (row: CustomerOrmEntity): Customer =>
  Customer.create({
    id: row.id,
    fullName: row.fullName,
    email: row.email,
    phone: row.phone,
  }).match({
    ok: (customer) => customer,
    err: (error) => {
      throw new Error(
        `Invalid customer row ${row.id}: ${JSON.stringify(error)}`,
      );
    },
  });

/** Converts a domain Customer into a database row. */
export const toCustomerRow = (
  customer: Customer,
): Partial<CustomerOrmEntity> => ({
  id: customer.id,
  fullName: customer.fullName,
  email: customer.email,
  phone: customer.phone,
});

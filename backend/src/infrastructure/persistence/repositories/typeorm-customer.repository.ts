import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CustomerRepository } from '../../../application/ports/customer.repository';
import { Customer } from '../../../domain/customer/customer';
import { CustomerOrmEntity } from '../entities/customer.orm-entity';
import { toCustomerRow, toDomainCustomer } from './customer.mapper';
@Injectable()
export class TypeOrmCustomerRepository implements CustomerRepository {
  constructor(
    @InjectRepository(CustomerOrmEntity)
    private readonly repository: Repository<CustomerOrmEntity>,
  ) {}

  async save(customer: Customer): Promise<void> {
    await this.repository.insert(toCustomerRow(customer));
  }

  async findById(id: string): Promise<Customer | null> {
    const row = await this.repository.findOneBy({ id });
    return row ? toDomainCustomer(row) : null;
  }
}

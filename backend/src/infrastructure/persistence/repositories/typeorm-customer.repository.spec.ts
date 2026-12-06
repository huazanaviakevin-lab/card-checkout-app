import { Repository } from 'typeorm';
import { buildCustomer } from '../../../application/use-cases/customer.test-helpers';
import { CustomerOrmEntity } from '../entities/customer.orm-entity';
import { TypeOrmCustomerRepository } from './typeorm-customer.repository';

const buildRow = (
  overrides: Partial<CustomerOrmEntity> = {},
): CustomerOrmEntity =>
  Object.assign(new CustomerOrmEntity(), {
    id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
    fullName: 'Ana María Gómez',
    email: 'ana.gomez@example.com',
    phone: '3001234567',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

const buildRepository = (orm: Partial<Repository<CustomerOrmEntity>>) =>
  new TypeOrmCustomerRepository(orm as Repository<CustomerOrmEntity>);

describe('TypeOrmCustomerRepository', () => {
  const customer = buildCustomer();

  describe('save', () => {
    it('inserts the customer row', async () => {
      const insert = jest.fn().mockResolvedValue(undefined);

      await buildRepository({ insert }).save(customer);

      expect(insert).toHaveBeenCalledWith({
        id: customer.id,
        fullName: 'Ana María Gómez',
        email: 'ana.gomez@example.com',
        phone: '3001234567',
      });
    });

    it('propagates database errors', async () => {
      const failure = new Error('connection lost');
      const insert = jest.fn().mockRejectedValue(failure);

      await expect(buildRepository({ insert }).save(customer)).rejects.toBe(
        failure,
      );
    });
  });

  describe('findById', () => {
    it('returns the customer when the row exists', async () => {
      const findOneBy = jest.fn().mockResolvedValue(buildRow());

      const found = await buildRepository({ findOneBy }).findById(customer.id);

      expect(findOneBy).toHaveBeenCalledWith({ id: customer.id });
      expect(found?.toPrimitives()).toEqual(customer.toPrimitives());
    });

    it('returns null when the row does not exist', async () => {
      const findOneBy = jest.fn().mockResolvedValue(null);

      expect(
        await buildRepository({ findOneBy }).findById(customer.id),
      ).toBeNull();
    });

    it('throws when a row breaks the customer rules', async () => {
      const findOneBy = jest
        .fn()
        .mockResolvedValue(buildRow({ email: 'broken' }));

      await expect(
        buildRepository({ findOneBy }).findById(customer.id),
      ).rejects.toThrow('Invalid customer row');
    });
  });
});

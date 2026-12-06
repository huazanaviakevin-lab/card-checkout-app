import { Repository } from 'typeorm';
import { buildTransaction } from '../../../application/use-cases/transaction.test-helpers';
import { TransactionOrmEntity } from '../entities/transaction.orm-entity';
import { TypeOrmTransactionRepository } from './typeorm-transaction.repository';

const transaction = buildTransaction();

const buildRow = (
  overrides: Partial<TransactionOrmEntity> = {},
): TransactionOrmEntity =>
  Object.assign(new TransactionOrmEntity(), {
    ...transaction.toPrimitives(),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

const buildRepository = (orm: Partial<Repository<TransactionOrmEntity>>) =>
  new TypeOrmTransactionRepository(orm as Repository<TransactionOrmEntity>);

describe('TypeOrmTransactionRepository', () => {
  describe('save', () => {
    it('inserts the transaction row', async () => {
      const insert = jest.fn().mockResolvedValue(undefined);

      await buildRepository({ insert }).save(transaction);

      expect(insert).toHaveBeenCalledWith(transaction.toPrimitives());
    });

    it('propagates database errors', async () => {
      const failure = new Error('connection lost');
      const insert = jest.fn().mockRejectedValue(failure);

      await expect(buildRepository({ insert }).save(transaction)).rejects.toBe(
        failure,
      );
    });
  });

  describe('update', () => {
    it('updates only the status and the provider id', async () => {
      const update = jest.fn().mockResolvedValue(undefined);
      const approved = buildTransaction({
        status: 'APPROVED',
        providerTransactionId: 'prov-1',
      });

      await buildRepository({ update }).update(approved);

      expect(update).toHaveBeenCalledWith(
        { id: approved.id },
        { status: 'APPROVED', providerTransactionId: 'prov-1' },
      );
    });
  });

  describe('findById', () => {
    it('returns the transaction when the row exists', async () => {
      const findOneBy = jest.fn().mockResolvedValue(buildRow());

      const found = await buildRepository({ findOneBy }).findById(
        transaction.id,
      );

      expect(findOneBy).toHaveBeenCalledWith({ id: transaction.id });
      expect(found?.toPrimitives()).toEqual(transaction.toPrimitives());
    });

    it('returns null when the row does not exist', async () => {
      const findOneBy = jest.fn().mockResolvedValue(null);

      expect(
        await buildRepository({ findOneBy }).findById(transaction.id),
      ).toBeNull();
    });

    it('throws when a row breaks the transaction rules', async () => {
      const findOneBy = jest.fn().mockResolvedValue(buildRow({ total: 1 }));

      await expect(
        buildRepository({ findOneBy }).findById(transaction.id),
      ).rejects.toThrow('Invalid transaction row');
    });
  });
});

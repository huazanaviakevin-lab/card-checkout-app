import { Repository } from 'typeorm';
import { buildTransaction } from '../../../application/use-cases/transaction.test-helpers';
import { TransactionItemOrmEntity } from '../entities/transaction-item.orm-entity';
import { TransactionOrmEntity } from '../entities/transaction.orm-entity';
import { TypeOrmTransactionRepository } from './typeorm-transaction.repository';

const SPEAKER = '0b9d6c1a-2e3f-4a5b-8c7d-6e5f4a3b2c1d';
const transaction = buildTransaction({
  items: [
    {
      productId: '6f1c2b0e-3a4d-4c5e-9f60-7a8b9c0d1e2f',
      quantity: 2,
      unitPrice: 189900,
    },
    { productId: SPEAKER, quantity: 1, unitPrice: 129900 },
  ],
});

const buildRow = (
  overrides: Partial<TransactionOrmEntity> = {},
): TransactionOrmEntity => {
  const { items, ...props } = transaction.toPrimitives();
  return Object.assign(new TransactionOrmEntity(), {
    ...props,
    items: items.map((item) =>
      Object.assign(new TransactionItemOrmEntity(), {
        transactionId: transaction.id,
        ...item,
      }),
    ),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });
};

const buildRepository = (orm: Partial<Repository<TransactionOrmEntity>>) =>
  new TypeOrmTransactionRepository(orm as Repository<TransactionOrmEntity>);

/** A manager whose transaction() runs the work like the database does. */
const managerWith = (insert: jest.Mock) => {
  const transactionFn = jest.fn((work: (m: { insert: jest.Mock }) => unknown) =>
    work({ insert }),
  );
  return {
    transactionFn,
    manager: {
      transaction: transactionFn,
    } as unknown as Repository<TransactionOrmEntity>['manager'],
  };
};

describe('TypeOrmTransactionRepository', () => {
  describe('save', () => {
    it('inserts the transaction and its items in one database transaction', async () => {
      const insert = jest.fn().mockResolvedValue(undefined);
      const { manager, transactionFn } = managerWith(insert);

      await buildRepository({ manager }).save(transaction);

      const { items, ...row } = transaction.toPrimitives();
      expect(transactionFn).toHaveBeenCalledTimes(1);
      expect(insert).toHaveBeenNthCalledWith(1, TransactionOrmEntity, row);
      expect(insert).toHaveBeenNthCalledWith(
        2,
        TransactionItemOrmEntity,
        items.map((item) => ({ transactionId: transaction.id, ...item })),
      );
    });

    it('propagates database errors', async () => {
      const failure = new Error('connection lost');
      const { manager } = managerWith(jest.fn().mockRejectedValue(failure));

      await expect(buildRepository({ manager }).save(transaction)).rejects.toBe(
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
    it('returns the transaction with its items when the row exists', async () => {
      const findOne = jest.fn().mockResolvedValue(buildRow());

      const found = await buildRepository({ findOne }).findById(transaction.id);

      expect(findOne).toHaveBeenCalledWith({
        where: { id: transaction.id },
        relations: { items: true },
        order: { items: { productId: 'ASC' } },
      });
      expect(found?.toPrimitives()).toEqual(transaction.toPrimitives());
    });

    it('returns null when the row does not exist', async () => {
      const findOne = jest.fn().mockResolvedValue(null);

      expect(
        await buildRepository({ findOne }).findById(transaction.id),
      ).toBeNull();
    });

    it.each([
      ['a total that does not match', { total: 1 }],
      ['no items loaded', { items: undefined }],
    ])('throws when a row has %s', async (_case, overrides) => {
      const findOne = jest.fn().mockResolvedValue(buildRow(overrides));

      await expect(
        buildRepository({ findOne }).findById(transaction.id),
      ).rejects.toThrow('Invalid transaction row');
    });
  });
});

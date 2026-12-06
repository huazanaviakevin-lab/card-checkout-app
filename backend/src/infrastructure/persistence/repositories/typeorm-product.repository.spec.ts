import { Repository } from 'typeorm';
import { ProductOrmEntity } from '../entities/product.orm-entity';
import { TypeOrmProductRepository } from './typeorm-product.repository';

const buildRow = (
  overrides: Partial<ProductOrmEntity> = {},
): ProductOrmEntity =>
  Object.assign(new ProductOrmEntity(), {
    id: '6f1c2b0e-3a4d-4c5e-9f60-7a8b9c0d1e2f',
    name: 'Wireless headphones',
    description: 'Bluetooth over-ear headphones',
    price: 189900,
    stock: 10,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

const buildRepository = (orm: Partial<Repository<ProductOrmEntity>>) =>
  new TypeOrmProductRepository(orm as Repository<ProductOrmEntity>);

describe('TypeOrmProductRepository', () => {
  describe('findAll', () => {
    it('returns the rows as domain products ordered by name', async () => {
      const find = jest.fn().mockResolvedValue([
        buildRow(),
        buildRow({
          id: '0b9d6c1a-2e3f-4a5b-8c7d-6e5f4a3b2c1d',
          name: 'Mouse',
        }),
      ]);

      const products = await buildRepository({ find }).findAll();

      expect(find).toHaveBeenCalledWith({ order: { name: 'ASC' } });
      expect(products.map((p) => p.name)).toEqual([
        'Wireless headphones',
        'Mouse',
      ]);
      expect(products[0].toPrimitives()).toEqual({
        id: '6f1c2b0e-3a4d-4c5e-9f60-7a8b9c0d1e2f',
        name: 'Wireless headphones',
        description: 'Bluetooth over-ear headphones',
        price: 189900,
        stock: 10,
      });
    });

    it('throws when a row breaks the product rules', async () => {
      const find = jest.fn().mockResolvedValue([buildRow({ stock: -1 })]);

      await expect(buildRepository({ find }).findAll()).rejects.toThrow(
        'Invalid product row',
      );
    });
  });

  describe('findById', () => {
    it('returns the product when the row exists', async () => {
      const findOneBy = jest.fn().mockResolvedValue(buildRow());

      const product = await buildRepository({ findOneBy }).findById(
        '6f1c2b0e-3a4d-4c5e-9f60-7a8b9c0d1e2f',
      );

      expect(findOneBy).toHaveBeenCalledWith({
        id: '6f1c2b0e-3a4d-4c5e-9f60-7a8b9c0d1e2f',
      });
      expect(product?.name).toBe('Wireless headphones');
    });

    it('returns null when the row does not exist', async () => {
      const findOneBy = jest.fn().mockResolvedValue(null);

      const product = await buildRepository({ findOneBy }).findById(
        '00000000-0000-4000-8000-000000000000',
      );

      expect(product).toBeNull();
    });
  });

  describe('findImage', () => {
    it('decodes the base64 image stored for the product', async () => {
      const findOne = jest
        .fn()
        .mockResolvedValue(
          buildRow({ image: 'UklGRg==', imageMimeType: 'image/webp' }),
        );

      const image = await buildRepository({ findOne }).findImage(
        '6f1c2b0e-3a4d-4c5e-9f60-7a8b9c0d1e2f',
      );

      expect(findOne).toHaveBeenCalledWith({
        where: { id: '6f1c2b0e-3a4d-4c5e-9f60-7a8b9c0d1e2f' },
        select: { id: true, image: true, imageMimeType: true },
      });
      expect(image?.mimeType).toBe('image/webp');
      expect(image?.content.toString('latin1')).toBe('RIFF');
    });

    it('returns null when the product does not exist', async () => {
      const findOne = jest.fn().mockResolvedValue(null);

      expect(
        await buildRepository({ findOne }).findImage(
          '00000000-0000-4000-8000-000000000000',
        ),
      ).toBeNull();
    });
  });

  describe('decreaseStock', () => {
    const HEADPHONES = '6f1c2b0e-3a4d-4c5e-9f60-7a8b9c0d1e2f';
    const SPEAKER = '0b9d6c1a-2e3f-4a5b-8c7d-6e5f4a3b2c1d';

    /** Runs the callback like a database transaction: a throw rolls back. */
    const repositoryAffecting = (...affected: (number | undefined)[]) => {
      const query = {
        update: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        execute: jest.fn(),
      };
      affected.forEach((count) =>
        query.execute.mockResolvedValueOnce({ affected: count }),
      );
      const manager = { createQueryBuilder: jest.fn().mockReturnValue(query) };
      const transaction = jest.fn((work: (m: typeof manager) => unknown) =>
        work(manager),
      );
      const repository = buildRepository({
        manager: {
          transaction,
        } as unknown as Repository<ProductOrmEntity>['manager'],
      });
      return { repository, query, transaction };
    };

    it('subtracts the units of every product in one transaction', async () => {
      const { repository, query, transaction } = repositoryAffecting(1, 1);

      const decreased = await repository.decreaseStock([
        { productId: HEADPHONES, quantity: 2 },
        { productId: SPEAKER, quantity: 1 },
      ]);

      expect(decreased).toBe(true);
      expect(transaction).toHaveBeenCalledTimes(1);
      expect(query.where).toHaveBeenNthCalledWith(
        1,
        'id = :id AND stock >= :quantity',
        { id: HEADPHONES, quantity: 2 },
      );
      expect(query.where).toHaveBeenNthCalledWith(
        2,
        'id = :id AND stock >= :quantity',
        { id: SPEAKER, quantity: 1 },
      );
    });

    it.each([0, undefined])(
      'rolls back and returns false when a product runs short (%p)',
      async (affected) => {
        const { repository, query } = repositoryAffecting(1, affected);

        const decreased = await repository.decreaseStock([
          { productId: HEADPHONES, quantity: 2 },
          { productId: SPEAKER, quantity: 99 },
        ]);

        expect(decreased).toBe(false);
        expect(query.execute).toHaveBeenCalledTimes(2);
      },
    );

    it('propagates database errors', async () => {
      const failure = new Error('connection lost');
      const { repository, query } = repositoryAffecting();
      query.execute.mockRejectedValue(failure);

      await expect(
        repository.decreaseStock([{ productId: HEADPHONES, quantity: 1 }]),
      ).rejects.toBe(failure);
    });
  });
});

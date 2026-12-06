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
    const buildQuery = (affected: number | undefined) => {
      const query = {
        update: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        execute: jest.fn().mockResolvedValue({ affected }),
      };
      return { query, createQueryBuilder: jest.fn().mockReturnValue(query) };
    };

    it('subtracts the units only when there is enough stock', async () => {
      const { query, createQueryBuilder } = buildQuery(1);

      const decreased = await buildRepository({
        createQueryBuilder,
      }).decreaseStock('6f1c2b0e-3a4d-4c5e-9f60-7a8b9c0d1e2f', 2);

      expect(decreased).toBe(true);
      expect(query.where).toHaveBeenCalledWith(
        'id = :id AND stock >= :quantity',
        { id: '6f1c2b0e-3a4d-4c5e-9f60-7a8b9c0d1e2f', quantity: 2 },
      );
    });

    it.each([0, undefined])(
      'returns false when no row was updated (%p)',
      async (affected) => {
        const { createQueryBuilder } = buildQuery(affected);

        const decreased = await buildRepository({
          createQueryBuilder,
        }).decreaseStock('6f1c2b0e-3a4d-4c5e-9f60-7a8b9c0d1e2f', 99);

        expect(decreased).toBe(false);
      },
    );
  });
});

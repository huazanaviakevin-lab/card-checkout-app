import { Repository } from 'typeorm';
import { buildDelivery } from '../../../application/use-cases/delivery.test-helpers';
import { DeliveryOrmEntity } from '../entities/delivery.orm-entity';
import { TypeOrmDeliveryRepository } from './typeorm-delivery.repository';

const buildRow = (
  overrides: Partial<DeliveryOrmEntity> = {},
): DeliveryOrmEntity =>
  Object.assign(new DeliveryOrmEntity(), {
    id: '7c6b5a4f-3e2d-4c1b-9a0f-8e7d6c5b4a3f',
    customerId: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
    address: 'Calle 26 # 68-35, Apto 501',
    city: 'Bogotá',
    department: 'Cundinamarca',
    status: 'PENDING',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

const buildRepository = (orm: Partial<Repository<DeliveryOrmEntity>>) =>
  new TypeOrmDeliveryRepository(orm as Repository<DeliveryOrmEntity>);

describe('TypeOrmDeliveryRepository', () => {
  const delivery = buildDelivery();

  describe('save', () => {
    it('inserts the delivery row', async () => {
      const insert = jest.fn().mockResolvedValue(undefined);

      await buildRepository({ insert }).save(delivery);

      expect(insert).toHaveBeenCalledWith({
        id: delivery.id,
        customerId: delivery.customerId,
        address: 'Calle 26 # 68-35, Apto 501',
        city: 'Bogotá',
        department: 'Cundinamarca',
        status: 'PENDING',
      });
    });

    it('propagates database errors', async () => {
      const failure = new Error('connection lost');
      const insert = jest.fn().mockRejectedValue(failure);

      await expect(buildRepository({ insert }).save(delivery)).rejects.toBe(
        failure,
      );
    });
  });

  describe('update', () => {
    it('updates the delivery status', async () => {
      const update = jest.fn().mockResolvedValue(undefined);

      await buildRepository({ update }).update(delivery.assign());

      expect(update).toHaveBeenCalledWith(
        { id: delivery.id },
        { status: 'ASSIGNED' },
      );
    });
  });

  describe('findById', () => {
    it('returns the delivery when the row exists', async () => {
      const findOneBy = jest.fn().mockResolvedValue(buildRow());

      const found = await buildRepository({ findOneBy }).findById(delivery.id);

      expect(findOneBy).toHaveBeenCalledWith({ id: delivery.id });
      expect(found?.toPrimitives()).toEqual(delivery.toPrimitives());
    });

    it('returns null when the row does not exist', async () => {
      const findOneBy = jest.fn().mockResolvedValue(null);

      expect(
        await buildRepository({ findOneBy }).findById(delivery.id),
      ).toBeNull();
    });

    it('throws when a row breaks the delivery rules', async () => {
      const findOneBy = jest.fn().mockResolvedValue(buildRow({ city: 'B' }));

      await expect(
        buildRepository({ findOneBy }).findById(delivery.id),
      ).rejects.toThrow('Invalid delivery row');
    });
  });
});

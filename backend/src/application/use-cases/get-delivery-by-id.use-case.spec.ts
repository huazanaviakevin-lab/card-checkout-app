import { DeliveryRepository } from '../ports/delivery.repository';
import {
  buildDelivery,
  InMemoryDeliveryRepository,
} from './delivery.test-helpers';
import { GetDeliveryByIdUseCase } from './get-delivery-by-id.use-case';

describe('GetDeliveryByIdUseCase', () => {
  const delivery = buildDelivery();
  const useCase = new GetDeliveryByIdUseCase(
    new InMemoryDeliveryRepository([delivery]),
  );

  it('returns the delivery when it exists', async () => {
    const result = await useCase.execute(delivery.id);

    expect(result.isOk() && result.value).toBe(delivery);
  });

  it('fails with DELIVERY_NOT_FOUND when it does not exist', async () => {
    const missingId = '00000000-0000-4000-8000-000000000000';

    const result = await useCase.execute(missingId);

    expect(result.isErr() && result.error).toEqual({
      type: 'DELIVERY_NOT_FOUND',
      deliveryId: missingId,
    });
  });

  it('fails with a repository error when the storage fails', async () => {
    const cause = new Error('db down');
    const failing: DeliveryRepository = {
      save: jest.fn(),
      update: jest.fn(),
      findById: jest.fn().mockRejectedValue(cause),
    };

    const result = await new GetDeliveryByIdUseCase(failing).execute(
      delivery.id,
    );

    expect(result.isErr() && result.error).toEqual({
      type: 'DELIVERY_REPOSITORY_ERROR',
      cause,
    });
  });
});

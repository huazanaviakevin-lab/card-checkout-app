import { CustomerRepository } from '../ports/customer.repository';
import { DeliveryRepository } from '../ports/delivery.repository';
import { CreateDeliveryUseCase } from './create-delivery.use-case';
import {
  buildCustomer,
  InMemoryCustomerRepository,
} from './customer.test-helpers';
import { InMemoryDeliveryRepository } from './delivery.test-helpers';

const NEW_ID = '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e';
const customer = buildCustomer();
const input = {
  customerId: customer.id,
  address: ' Carrera 7   # 32-16 ',
  city: 'Medellín',
  department: 'Antioquia',
};

const setup = () => {
  const deliveries = new InMemoryDeliveryRepository();
  const customers = new InMemoryCustomerRepository([customer]);
  const useCase = new CreateDeliveryUseCase(
    deliveries,
    customers,
    () => NEW_ID,
  );
  return { deliveries, useCase };
};

describe('CreateDeliveryUseCase', () => {
  it('creates and saves a normalized delivery', async () => {
    const { deliveries, useCase } = setup();

    const result = await useCase.execute(input);

    expect(result.isOk() && result.value.toPrimitives()).toEqual({
      id: NEW_ID,
      customerId: customer.id,
      address: 'Carrera 7 # 32-16',
      city: 'Medellín',
      department: 'Antioquia',
      status: 'PENDING',
    });
    expect(deliveries.items).toHaveLength(1);
  });

  it('generates a UUID when no id generator is given', async () => {
    const result = await new CreateDeliveryUseCase(
      new InMemoryDeliveryRepository(),
      new InMemoryCustomerRepository([customer]),
    ).execute(input);

    expect(result.isOk() && result.value.id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('fails with INVALID_DELIVERY and saves nothing when the data is invalid', async () => {
    const { deliveries, useCase } = setup();

    const result = await useCase.execute({ ...input, city: 'B' });

    expect(result.isErr() && result.error).toEqual({
      type: 'INVALID_DELIVERY',
      reason: 'city must have between 2 and 80 characters',
    });
    expect(deliveries.items).toHaveLength(0);
  });

  it('fails with DELIVERY_CUSTOMER_NOT_FOUND when the customer does not exist', async () => {
    const { deliveries, useCase } = setup();
    const missingId = '00000000-0000-4000-8000-000000000000';

    const result = await useCase.execute({ ...input, customerId: missingId });

    expect(result.isErr() && result.error).toEqual({
      type: 'DELIVERY_CUSTOMER_NOT_FOUND',
      customerId: missingId,
    });
    expect(deliveries.items).toHaveLength(0);
  });

  it('fails with a repository error when the customer lookup fails', async () => {
    const cause = new Error('db down');
    const customers: CustomerRepository = {
      save: jest.fn(),
      findById: jest.fn().mockRejectedValue(cause),
    };
    const deliveries = new InMemoryDeliveryRepository();

    const result = await new CreateDeliveryUseCase(
      deliveries,
      customers,
      () => NEW_ID,
    ).execute(input);

    expect(result.isErr() && result.error).toEqual({
      type: 'DELIVERY_REPOSITORY_ERROR',
      cause,
    });
    expect(deliveries.items).toHaveLength(0);
  });

  it('fails with a repository error when saving fails', async () => {
    const cause = new Error('db down');
    const deliveries: DeliveryRepository = {
      save: jest.fn().mockRejectedValue(cause),
      update: jest.fn(),
      findById: jest.fn(),
    };

    const result = await new CreateDeliveryUseCase(
      deliveries,
      new InMemoryCustomerRepository([customer]),
      () => NEW_ID,
    ).execute(input);

    expect(result.isErr() && result.error).toEqual({
      type: 'DELIVERY_REPOSITORY_ERROR',
      cause,
    });
  });
});

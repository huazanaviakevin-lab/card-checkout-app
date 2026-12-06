import { CustomerRepository } from '../ports/customer.repository';
import { CreateCustomerUseCase } from './create-customer.use-case';
import {
  buildCustomer,
  InMemoryCustomerRepository,
} from './customer.test-helpers';

const NEW_ID = '9f8e7d6c-5b4a-4c3d-8e2f-1a0b9c8d7e6f';
const input = {
  fullName: 'Carlos Pérez',
  email: 'Carlos.Perez@Example.com',
  phone: '+57 310 555 1234',
};

describe('CreateCustomerUseCase', () => {
  it('creates and saves a normalized customer', async () => {
    const repository = new InMemoryCustomerRepository();
    const useCase = new CreateCustomerUseCase(repository, () => NEW_ID);

    const result = await useCase.execute(input);

    expect(result.isOk() && result.value.toPrimitives()).toEqual({
      id: NEW_ID,
      fullName: 'Carlos Pérez',
      email: 'carlos.perez@example.com',
      phone: '3105551234',
    });
    expect(repository.items).toHaveLength(1);
  });

  it('generates a UUID when no id generator is given', async () => {
    const result = await new CreateCustomerUseCase(
      new InMemoryCustomerRepository(),
    ).execute(input);

    expect(result.isOk() && result.value.id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('creates a new customer even when the email was used before', async () => {
    const repository = new InMemoryCustomerRepository([
      buildCustomer({ email: 'carlos.perez@example.com' }),
    ]);
    const useCase = new CreateCustomerUseCase(repository, () => NEW_ID);

    const result = await useCase.execute(input);

    expect(result.isOk() && result.value.id).toBe(NEW_ID);
    expect(repository.items).toHaveLength(2);
  });

  it('fails with INVALID_CUSTOMER and saves nothing when the data is invalid', async () => {
    const repository = new InMemoryCustomerRepository();
    const useCase = new CreateCustomerUseCase(repository, () => NEW_ID);

    const result = await useCase.execute({ ...input, email: 'not-an-email' });

    expect(result.isErr() && result.error).toEqual({
      type: 'INVALID_CUSTOMER',
      reason: 'email is not valid',
    });
    expect(repository.items).toHaveLength(0);
  });

  it('fails with a repository error when saving fails', async () => {
    const cause = new Error('db down');
    const repository: CustomerRepository = {
      findById: jest.fn(),
      save: jest.fn().mockRejectedValue(cause),
    };

    const result = await new CreateCustomerUseCase(
      repository,
      () => NEW_ID,
    ).execute(input);

    expect(result.isErr() && result.error).toEqual({
      type: 'CUSTOMER_REPOSITORY_ERROR',
      cause,
    });
  });
});

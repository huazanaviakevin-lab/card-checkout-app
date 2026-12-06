import { CustomerRepository } from '../ports/customer.repository';
import {
  buildCustomer,
  InMemoryCustomerRepository,
} from './customer.test-helpers';
import { GetCustomerByIdUseCase } from './get-customer-by-id.use-case';

describe('GetCustomerByIdUseCase', () => {
  const customer = buildCustomer();
  const useCase = new GetCustomerByIdUseCase(
    new InMemoryCustomerRepository([customer]),
  );

  it('returns the customer when it exists', async () => {
    const result = await useCase.execute(customer.id);

    expect(result.isOk() && result.value).toBe(customer);
  });

  it('fails with CUSTOMER_NOT_FOUND when it does not exist', async () => {
    const missingId = '00000000-0000-4000-8000-000000000000';

    const result = await useCase.execute(missingId);

    expect(result.isErr() && result.error).toEqual({
      type: 'CUSTOMER_NOT_FOUND',
      customerId: missingId,
    });
  });

  it('fails with a repository error when the storage fails', async () => {
    const cause = new Error('db down');
    const failing: CustomerRepository = {
      save: jest.fn(),
      findById: jest.fn().mockRejectedValue(cause),
    };

    const result = await new GetCustomerByIdUseCase(failing).execute(
      customer.id,
    );

    expect(result.isErr() && result.error).toEqual({
      type: 'CUSTOMER_REPOSITORY_ERROR',
      cause,
    });
  });
});

import { PaymentGateway } from '../ports/payment-gateway';
import { TransactionRepository } from '../ports/transaction.repository';
import {
  buildDelivery,
  InMemoryDeliveryRepository,
} from './delivery.test-helpers';
import { GetTransactionByIdUseCase } from './get-transaction-by-id.use-case';
import {
  buildProduct,
  InMemoryProductRepository,
} from './product.test-helpers';
import { SettleTransaction } from './settle-transaction';
import {
  buildTransaction,
  FakePaymentGateway,
  InMemoryTransactionRepository,
} from './transaction.test-helpers';

const MISSING_ID = '00000000-0000-4000-8000-000000000000';

const setup = (
  gateway: PaymentGateway,
  stored = buildTransaction({ providerTransactionId: 'prov-1' }),
) => {
  const transactions = new InMemoryTransactionRepository([stored]);
  const products = new InMemoryProductRepository([buildProduct({ stock: 5 })]);
  const deliveries = new InMemoryDeliveryRepository([buildDelivery()]);
  const useCase = new GetTransactionByIdUseCase(
    transactions,
    gateway,
    new SettleTransaction(transactions, products, deliveries),
  );
  return { stored, transactions, products, useCase };
};

describe('GetTransactionByIdUseCase', () => {
  it('settles a pending transaction with the latest provider status', async () => {
    const gateway = new FakePaymentGateway({
      id: 'prov-1',
      status: 'APPROVED',
    });
    const findPayment = jest.spyOn(gateway, 'findPayment');
    const { stored, products, useCase } = setup(gateway);

    const result = await useCase.execute(stored.id);

    expect(findPayment).toHaveBeenCalledWith('prov-1');
    expect(result.isOk() && result.value.status).toBe('APPROVED');
    expect(products.items[0].stock).toBe(4);
  });

  it('keeps it pending while the provider has no final status', async () => {
    const { stored, useCase } = setup(new FakePaymentGateway());

    const result = await useCase.execute(stored.id);

    expect(result.isOk() && result.value.status).toBe('PENDING');
  });

  it('returns the pending transaction when the provider cannot be reached', async () => {
    const gateway: PaymentGateway = {
      payWithCard: jest.fn(),
      getAcceptanceTokens: jest.fn(),
      findPayment: jest.fn().mockRejectedValue(new Error('timeout')),
    };
    const { stored, useCase } = setup(gateway);

    const result = await useCase.execute(stored.id);

    expect(result.isOk() && result.value.status).toBe('PENDING');
  });

  it.each([
    ['is already final', buildTransaction({ status: 'DECLINED' })],
    ['has no provider payment', buildTransaction()],
  ])(
    'does not call the provider when the transaction %s',
    async (_case, stored) => {
      const gateway = new FakePaymentGateway();
      const findPayment = jest.spyOn(gateway, 'findPayment');
      const { useCase } = setup(gateway, stored);

      const result = await useCase.execute(stored.id);

      expect(result.isOk() && result.value).toBe(stored);
      expect(findPayment).not.toHaveBeenCalled();
    },
  );

  it('fails with TRANSACTION_NOT_FOUND when it does not exist', async () => {
    const { useCase } = setup(new FakePaymentGateway());

    const result = await useCase.execute(MISSING_ID);

    expect(result.isErr() && result.error).toEqual({
      type: 'TRANSACTION_NOT_FOUND',
      transactionId: MISSING_ID,
    });
  });

  it('fails with a repository error when the lookup fails', async () => {
    const cause = new Error('db down');
    const transactions: TransactionRepository = {
      save: jest.fn(),
      update: jest.fn(),
      findById: jest.fn().mockRejectedValue(cause),
    };
    const products = new InMemoryProductRepository();
    const deliveries = new InMemoryDeliveryRepository();

    const result = await new GetTransactionByIdUseCase(
      transactions,
      new FakePaymentGateway(),
      new SettleTransaction(transactions, products, deliveries),
    ).execute(MISSING_ID);

    expect(result.isErr() && result.error).toEqual({
      type: 'TRANSACTION_REPOSITORY_ERROR',
      cause,
    });
  });
});

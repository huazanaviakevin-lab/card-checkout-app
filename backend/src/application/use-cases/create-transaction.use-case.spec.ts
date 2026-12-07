import { PaymentGateway, PaymentResult } from '../ports/payment-gateway';
import { TransactionRepository } from '../ports/transaction.repository';
import {
  CreateTransactionInput,
  CreateTransactionUseCase,
} from './create-transaction.use-case';
import {
  buildCustomer,
  InMemoryCustomerRepository,
} from './customer.test-helpers';
import {
  buildDelivery,
  InMemoryDeliveryRepository,
} from './delivery.test-helpers';
import {
  buildProduct,
  InMemoryProductRepository,
} from './product.test-helpers';
import { SettleTransaction } from './settle-transaction';
import {
  FakePaymentGateway,
  InMemoryTransactionRepository,
  TEST_FEES,
} from './transaction.test-helpers';

const NEW_ID = '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f';
const MISSING_ID = '00000000-0000-4000-8000-000000000000';
const product = buildProduct({ stock: 5 });
const speaker = buildProduct({
  id: '0b9d6c1a-2e3f-4a5b-8c7d-6e5f4a3b2c1d',
  name: 'Speaker',
  price: 129900,
  stock: 3,
});
const customer = buildCustomer();
const delivery = buildDelivery({ customerId: customer.id });

const input: CreateTransactionInput = {
  items: [
    { productId: product.id, quantity: 2 },
    { productId: speaker.id, quantity: 1 },
  ],
  customerId: customer.id,
  deliveryId: delivery.id,
  cardToken: 'tok_test_123',
  installments: 1,
  acceptanceToken: 'acceptance-token',
  acceptPersonalAuth: 'personal-auth-token',
};

interface SetupOptions {
  gateway?: PaymentGateway;
  transactions?: TransactionRepository;
  deliveries?: InMemoryDeliveryRepository;
}

const setup = (options: SetupOptions = {}) => {
  const stored = new InMemoryTransactionRepository();
  const transactions = options.transactions ?? stored;
  const products = new InMemoryProductRepository([product, speaker]);
  const customers = new InMemoryCustomerRepository([customer]);
  const deliveries =
    options.deliveries ?? new InMemoryDeliveryRepository([delivery]);
  const gateway = options.gateway ?? new FakePaymentGateway();
  const settle = new SettleTransaction(transactions, products, deliveries);
  const useCase = new CreateTransactionUseCase(
    transactions,
    products,
    customers,
    deliveries,
    gateway,
    settle,
    TEST_FEES,
    () => NEW_ID,
  );
  return { transactions: stored, products, deliveries, gateway, useCase };
};

const failingGateway = (): PaymentGateway => ({
  payWithCard: jest.fn().mockRejectedValue(new Error('provider down')),
  findPayment: jest.fn(),
  getAcceptanceTokens: jest.fn(),
});

describe('CreateTransactionUseCase', () => {
  it('creates a pending transaction and charges the card', async () => {
    const gateway = new FakePaymentGateway();
    const { transactions, useCase } = setup({ gateway });

    const result = await useCase.execute(input);

    expect(result.isOk() && result.value.toPrimitives()).toEqual({
      id: NEW_ID,
      customerId: customer.id,
      deliveryId: delivery.id,
      items: [
        { productId: product.id, quantity: 2, unitPrice: 189900 },
        { productId: speaker.id, quantity: 1, unitPrice: 129900 },
      ],
      subtotal: 509700,
      baseFee: 3000,
      deliveryFee: 10000,
      total: 522700,
      status: 'PENDING',
      providerTransactionId: 'prov-1',
    });
    expect(transactions.items[0].providerTransactionId).toBe('prov-1');
    expect(gateway.requests).toEqual([
      {
        reference: NEW_ID,
        amountInCents: 52270000,
        customerEmail: customer.email,
        cardToken: 'tok_test_123',
        installments: 1,
        acceptanceToken: 'acceptance-token',
        acceptPersonalAuth: 'personal-auth-token',
      },
    ]);
  });

  it('settles at once when the provider answers with a final status', async () => {
    const approved: PaymentResult = { id: 'prov-9', status: 'APPROVED' };
    const { products, deliveries, useCase } = setup({
      gateway: new FakePaymentGateway(approved),
    });

    const result = await useCase.execute(input);

    expect(result.isOk() && result.value.status).toBe('APPROVED');
    expect(products.items.map((p) => p.stock)).toEqual([3, 2]);
    expect(deliveries.items[0].status).toBe('ASSIGNED');
  });

  it('ends in ERROR when the provider cannot process the payment', async () => {
    const { transactions, products, useCase } = setup({
      gateway: failingGateway(),
    });

    const result = await useCase.execute(input);

    expect(result.isOk() && result.value.status).toBe('ERROR');
    expect(transactions.items[0].status).toBe('ERROR');
    expect(transactions.items[0].providerTransactionId).toBeNull();
    expect(products.items[0].stock).toBe(5);
  });

  it.each([
    [
      'a product',
      {
        items: [
          { productId: product.id, quantity: 1 },
          { productId: MISSING_ID, quantity: 1 },
        ],
      },
      { type: 'TRANSACTION_PRODUCT_NOT_FOUND', productId: MISSING_ID },
    ],
    [
      'the customer',
      { customerId: MISSING_ID },
      { type: 'TRANSACTION_CUSTOMER_NOT_FOUND', customerId: MISSING_ID },
    ],
    [
      'the delivery',
      { deliveryId: MISSING_ID },
      { type: 'TRANSACTION_DELIVERY_NOT_FOUND', deliveryId: MISSING_ID },
    ],
  ])('fails when %s does not exist', async (_case, overrides, expected) => {
    const { transactions, gateway, useCase } = setup();

    const result = await useCase.execute({ ...input, ...overrides });

    expect(result.isErr() && result.error).toEqual(expected);
    expect(transactions.items).toHaveLength(0);
    expect((gateway as FakePaymentGateway).requests).toHaveLength(0);
  });

  it('fails when the delivery belongs to another customer', async () => {
    const otherDelivery = buildDelivery({
      customerId: '00000000-0000-4000-8000-0000000000aa',
    });
    const { useCase } = setup({
      deliveries: new InMemoryDeliveryRepository([otherDelivery]),
    });

    const result = await useCase.execute(input);

    expect(result.isErr() && result.error).toEqual({
      type: 'INVALID_TRANSACTION',
      reason: 'delivery does not belong to the customer',
    });
  });

  it('fails when the delivery was already assigned', async () => {
    const { useCase } = setup({
      deliveries: new InMemoryDeliveryRepository([delivery.assign()]),
    });

    const result = await useCase.execute(input);

    expect(result.isErr() && result.error).toEqual({
      type: 'INVALID_TRANSACTION',
      reason: 'delivery is already assigned',
    });
  });

  it('fails with INVALID_TRANSACTION when the quantity is not allowed', async () => {
    const { transactions, useCase } = setup();

    const result = await useCase.execute({
      ...input,
      items: [{ productId: product.id, quantity: 0 }],
    });

    expect(result.isErr() && result.error).toEqual({
      type: 'INVALID_TRANSACTION',
      reason: 'quantity must be an integer between 1 and 10',
    });
    expect(transactions.items).toHaveLength(0);
  });

  it('fails with INVALID_TRANSACTION when a product is repeated', async () => {
    const { useCase } = setup();

    const result = await useCase.execute({
      ...input,
      items: [
        { productId: product.id, quantity: 1 },
        { productId: product.id, quantity: 1 },
      ],
    });

    expect(result.isErr() && result.error).toEqual({
      type: 'INVALID_TRANSACTION',
      reason: 'items must not repeat a product',
    });
  });

  it('fails with INSUFFICIENT_STOCK naming the product that runs short', async () => {
    const { transactions, useCase } = setup();

    const result = await useCase.execute({
      ...input,
      items: [
        { productId: product.id, quantity: 2 },
        { productId: speaker.id, quantity: 4 },
      ],
    });

    expect(result.isErr() && result.error).toEqual({
      type: 'INSUFFICIENT_STOCK',
      productId: speaker.id,
      available: 3,
      requested: 4,
    });
    expect(transactions.items).toHaveLength(0);
  });

  it('fails with a repository error when saving fails and does not charge', async () => {
    const cause = new Error('db down');
    const gateway = new FakePaymentGateway();
    const { useCase } = setup({
      gateway,
      transactions: {
        save: jest.fn().mockRejectedValue(cause),
        update: jest.fn(),
        findById: jest.fn(),
      },
    });

    const result = await useCase.execute(input);

    expect(result.isErr() && result.error).toEqual({
      type: 'TRANSACTION_REPOSITORY_ERROR',
      cause,
    });
    expect(gateway.requests).toHaveLength(0);
  });

  it('fails with a repository error when linking the payment fails', async () => {
    const cause = new Error('db down');
    const { useCase } = setup({
      transactions: {
        save: jest.fn().mockResolvedValue(undefined),
        update: jest.fn().mockRejectedValue(cause),
        findById: jest.fn(),
      },
    });

    const result = await useCase.execute(input);

    expect(result.isErr() && result.error).toEqual({
      type: 'TRANSACTION_REPOSITORY_ERROR',
      cause,
    });
  });

  it('uses the id chosen by the client', async () => {
    const clientId = '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a';
    const gateway = new FakePaymentGateway();
    const { transactions, useCase } = setup({ gateway });

    const result = await useCase.execute({ ...input, id: clientId });

    expect(result.isOk() && result.value.id).toBe(clientId);
    expect(transactions.items[0].id).toBe(clientId);
    expect(gateway.requests[0].reference).toBe(clientId);
  });

  it('never charges twice for a repeated id', async () => {
    const gateway = new FakePaymentGateway();
    const { useCase } = setup({ gateway });
    await useCase.execute(input);

    const result = await useCase.execute({ ...input, id: NEW_ID });

    expect(result.isErr() && result.error).toEqual({
      type: 'TRANSACTION_ALREADY_EXISTS',
      transactionId: NEW_ID,
    });
    expect(gateway.requests).toHaveLength(1);
  });

  it('fails with a repository error when the id cannot be checked', async () => {
    const cause = new Error('db down');
    const gateway = new FakePaymentGateway();
    const { useCase } = setup({
      gateway,
      transactions: {
        save: jest.fn(),
        update: jest.fn(),
        findById: jest.fn().mockRejectedValue(cause),
      },
    });

    const result = await useCase.execute(input);

    expect(result.isErr() && result.error).toEqual({
      type: 'TRANSACTION_REPOSITORY_ERROR',
      cause,
    });
    expect(gateway.requests).toHaveLength(0);
  });

  it('generates a UUID when no id generator is given', async () => {
    const transactions = new InMemoryTransactionRepository();
    const products = new InMemoryProductRepository([product, speaker]);
    const deliveries = new InMemoryDeliveryRepository([delivery]);

    const result = await new CreateTransactionUseCase(
      transactions,
      products,
      new InMemoryCustomerRepository([customer]),
      deliveries,
      new FakePaymentGateway(),
      new SettleTransaction(transactions, products, deliveries),
      TEST_FEES,
    ).execute(input);

    expect(result.isOk() && result.value.id).toMatch(/^[0-9a-f-]{36}$/);
  });
});

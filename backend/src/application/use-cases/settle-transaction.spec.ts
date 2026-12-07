import { DeliveryRepository } from '../ports/delivery.repository';
import { ProductRepository } from '../ports/product.repository';
import { TransactionRepository } from '../ports/transaction.repository';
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
  buildTransaction,
  InMemoryTransactionRepository,
} from './transaction.test-helpers';

const headphones = buildProduct({ stock: 5 });
const speaker = buildProduct({
  id: '0b9d6c1a-2e3f-4a5b-8c7d-6e5f4a3b2c1d',
  price: 129900,
  stock: 3,
});

const stocks = (products: InMemoryProductRepository) =>
  products.items.map((product) => product.stock);

const setup = () => {
  const pending = buildTransaction({
    items: [
      { productId: headphones.id, quantity: 2, unitPrice: 189900 },
      { productId: speaker.id, quantity: 1, unitPrice: 129900 },
    ],
  });
  const transactions = new InMemoryTransactionRepository([pending]);
  const products = new InMemoryProductRepository([headphones, speaker]);
  const deliveries = new InMemoryDeliveryRepository([buildDelivery()]);
  const settle = new SettleTransaction(transactions, products, deliveries);
  return { pending, transactions, products, deliveries, settle };
};

describe('SettleTransaction', () => {
  it('approves the transaction, takes the stock of every item and assigns the delivery', async () => {
    const { pending, transactions, products, deliveries, settle } = setup();
    const decrease = jest.spyOn(products, 'decreaseStock');

    const result = await settle.execute(pending, 'APPROVED');

    expect(result.isOk() && result.value.status).toBe('APPROVED');
    expect(transactions.items[0].status).toBe('APPROVED');
    expect(decrease).toHaveBeenCalledWith([
      { productId: headphones.id, quantity: 2 },
      { productId: speaker.id, quantity: 1 },
    ]);
    expect(stocks(products)).toEqual([3, 2]);
    expect(deliveries.items[0].status).toBe('ASSIGNED');
  });

  it.each(['DECLINED', 'VOIDED', 'ERROR'] as const)(
    'stores %s without touching stock or delivery',
    async (status) => {
      const { pending, transactions, products, deliveries, settle } = setup();

      const result = await settle.execute(pending, status);

      expect(result.isOk() && result.value.status).toBe(status);
      expect(transactions.items[0].status).toBe(status);
      expect(stocks(products)).toEqual([5, 3]);
      expect(deliveries.items[0].status).toBe('PENDING');
    },
  );

  it('keeps the transaction as it is while the payment is pending', async () => {
    const { pending, transactions, settle } = setup();
    const update = jest.spyOn(transactions, 'update');

    const result = await settle.execute(pending, 'PENDING');

    expect(result.isOk() && result.value).toBe(pending);
    expect(update).not.toHaveBeenCalled();
  });

  it('does nothing when the transaction is already final', async () => {
    const { transactions, products, settle } = setup();
    const approved = buildTransaction({ status: 'APPROVED' });
    const update = jest.spyOn(transactions, 'update');

    const result = await settle.execute(approved, 'DECLINED');

    expect(result.isOk() && result.value.status).toBe('APPROVED');
    expect(update).not.toHaveBeenCalled();
    expect(stocks(products)).toEqual([5, 3]);
  });

  it('skips the delivery when it no longer exists', async () => {
    const { pending, transactions, products } = setup();
    const deliveries = new InMemoryDeliveryRepository();
    const update = jest.spyOn(deliveries, 'update');

    const result = await new SettleTransaction(
      transactions,
      products,
      deliveries,
    ).execute(pending, 'APPROVED');

    expect(result.isOk() && result.value.status).toBe('APPROVED');
    expect(update).not.toHaveBeenCalled();
  });

  it('fails with a repository error when the update fails', async () => {
    const { pending, products, deliveries } = setup();
    const cause = new Error('db down');
    const transactions: TransactionRepository = {
      save: jest.fn(),
      update: jest.fn().mockRejectedValue(cause),
      findById: jest.fn(),
    };

    const result = await new SettleTransaction(
      transactions,
      products,
      deliveries,
    ).execute(pending, 'APPROVED');

    expect(result.isErr() && result.error).toEqual({
      type: 'TRANSACTION_REPOSITORY_ERROR',
      cause,
    });
  });

  it('fails with a repository error when the stock cannot be updated', async () => {
    const { pending, transactions } = setup();
    const cause = new Error('db down');
    const products: ProductRepository = {
      findAll: jest.fn(),
      findById: jest.fn(),
      findImage: jest.fn(),
      decreaseStock: jest.fn().mockRejectedValue(cause),
    };
    const deliveries: DeliveryRepository = new InMemoryDeliveryRepository();

    const result = await new SettleTransaction(
      transactions,
      products,
      deliveries,
    ).execute(pending, 'APPROVED');

    expect(result.isErr() && result.error).toEqual({
      type: 'TRANSACTION_REPOSITORY_ERROR',
      cause,
    });
  });
});

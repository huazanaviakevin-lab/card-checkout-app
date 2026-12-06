import {
  Transaction,
  TransactionProps,
} from '../../domain/transaction/transaction';
import {
  CardPaymentRequest,
  PaymentGateway,
  PaymentResult,
} from '../ports/payment-gateway';
import { TransactionRepository } from '../ports/transaction.repository';

export const TEST_FEES = { baseFee: 3000, deliveryFee: 10000 };

export const buildTransaction = (
  overrides: Partial<TransactionProps> = {},
): Transaction => {
  const props: TransactionProps = {
    id: '9e8d7c6b-5a4f-4e3d-8c2b-1a0f9e8d7c6b',
    productId: '6f1c2b0e-3a4d-4c5e-9f60-7a8b9c0d1e2f',
    customerId: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
    deliveryId: '7c6b5a4f-3e2d-4c1b-9a0f-8e7d6c5b4a3f',
    quantity: 1,
    unitPrice: 189900,
    baseFee: TEST_FEES.baseFee,
    deliveryFee: TEST_FEES.deliveryFee,
    total: 202900,
    status: 'PENDING',
    providerTransactionId: null,
    ...overrides,
  };
  return Transaction.restore(props).unwrapOr(undefined as never);
};

export class InMemoryTransactionRepository implements TransactionRepository {
  constructor(readonly items: Transaction[] = []) {}

  save(transaction: Transaction): Promise<void> {
    this.items.push(transaction);
    return Promise.resolve();
  }

  update(transaction: Transaction): Promise<void> {
    const index = this.items.findIndex((t) => t.id === transaction.id);
    this.items[index] = transaction;
    return Promise.resolve();
  }

  findById(id: string): Promise<Transaction | null> {
    return Promise.resolve(this.items.find((t) => t.id === id) ?? null);
  }
}

/** Payment gateway double that answers with a fixed result. */
export class FakePaymentGateway implements PaymentGateway {
  readonly requests: CardPaymentRequest[] = [];

  constructor(
    private readonly result: PaymentResult = {
      id: 'prov-1',
      status: 'PENDING',
    },
  ) {}

  payWithCard(request: CardPaymentRequest): Promise<PaymentResult> {
    this.requests.push(request);
    return Promise.resolve(this.result);
  }

  findPayment(id: string): Promise<PaymentResult> {
    return Promise.resolve({ ...this.result, id });
  }
}

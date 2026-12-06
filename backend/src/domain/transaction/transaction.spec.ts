import {
  OpenTransactionInput,
  Transaction,
  TransactionProps,
} from './transaction';

const openInput: OpenTransactionInput = {
  id: '9e8d7c6b-5a4f-4e3d-8c2b-1a0f9e8d7c6b',
  productId: '6f1c2b0e-3a4d-4c5e-9f60-7a8b9c0d1e2f',
  customerId: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
  deliveryId: '7c6b5a4f-3e2d-4c1b-9a0f-8e7d6c5b4a3f',
  quantity: 2,
  unitPrice: 189900,
  fees: { baseFee: 3000, deliveryFee: 10000 },
};

const open = (overrides: Partial<OpenTransactionInput> = {}) =>
  Transaction.open({ ...openInput, ...overrides });

const opened = (): Transaction => open().unwrapOr(undefined as never);

const storedProps: TransactionProps = {
  ...opened().toPrimitives(),
};

describe('Transaction', () => {
  describe('open', () => {
    it('starts in PENDING and computes the total in COP', () => {
      const result = open();

      expect(result.isOk() && result.value.toPrimitives()).toEqual({
        id: openInput.id,
        productId: openInput.productId,
        customerId: openInput.customerId,
        deliveryId: openInput.deliveryId,
        quantity: 2,
        unitPrice: 189900,
        baseFee: 3000,
        deliveryFee: 10000,
        total: 392800,
        status: 'PENDING',
        providerTransactionId: null,
      });
    });

    it('exposes its data through getters', () => {
      const transaction = opened();

      expect(transaction.id).toBe(openInput.id);
      expect(transaction.reference).toBe(openInput.id);
      expect(transaction.productId).toBe(openInput.productId);
      expect(transaction.customerId).toBe(openInput.customerId);
      expect(transaction.deliveryId).toBe(openInput.deliveryId);
      expect(transaction.quantity).toBe(2);
      expect(transaction.unitPrice).toBe(189900);
      expect(transaction.baseFee).toBe(3000);
      expect(transaction.deliveryFee).toBe(10000);
      expect(transaction.total).toBe(392800);
      expect(transaction.amountInCents).toBe(39280000);
      expect(transaction.status).toBe('PENDING');
      expect(transaction.providerTransactionId).toBeNull();
      expect(transaction.isPending()).toBe(true);
      expect(transaction.isApproved()).toBe(false);
    });

    it.each([0, -1, 1.5, 11])('rejects a quantity of %p', (quantity) => {
      const result = open({ quantity });

      expect(result.isErr() && result.error).toEqual({
        type: 'INVALID_TRANSACTION',
        reason: 'quantity must be an integer between 1 and 10',
      });
    });

    it.each([
      ['a unit price of zero', { unitPrice: 0 }],
      ['a decimal unit price', { unitPrice: 10.5 }],
      ['a negative fee', { fees: { baseFee: -1, deliveryFee: 0 } }],
    ])('rejects %s', (_case, overrides) => {
      const result = open(overrides);

      expect(result.isErr() && result.error).toEqual({
        type: 'INVALID_TRANSACTION',
        reason: 'amounts must be integers in COP',
      });
    });
  });

  describe('restore', () => {
    it('rebuilds a stored transaction', () => {
      const stored = {
        ...storedProps,
        status: 'APPROVED' as const,
        providerTransactionId: 'prov-1',
      };

      const result = Transaction.restore(stored);

      expect(result.isOk() && result.value.toPrimitives()).toEqual(stored);
    });

    it.each([
      [
        'a zero quantity',
        { quantity: 0 },
        'quantity must be a positive integer',
      ],
      [
        'a total that does not match',
        { total: 1 },
        'total does not match its amounts',
      ],
      ['an unknown status', { status: 'LOST' as never }, 'unknown status LOST'],
    ])('rejects %s', (_case, overrides, reason) => {
      const result = Transaction.restore({ ...storedProps, ...overrides });

      expect(result.isErr() && result.error).toEqual({
        type: 'INVALID_TRANSACTION',
        reason,
      });
    });
  });

  describe('linkToProvider', () => {
    it('stores the provider transaction id', () => {
      const result = opened().linkToProvider('prov-1');

      expect(result.isOk() && result.value.providerTransactionId).toBe(
        'prov-1',
      );
    });

    it('rejects linking a transaction that is not pending', () => {
      const approved = opened()
        .complete('APPROVED')
        .unwrapOr(undefined as never);

      const result = approved.linkToProvider('prov-1');

      expect(result.isErr() && result.error).toEqual({
        type: 'INVALID_TRANSACTION',
        reason: 'only a pending transaction can be linked',
      });
    });
  });

  describe('complete', () => {
    it.each(['APPROVED', 'DECLINED', 'VOIDED', 'ERROR'] as const)(
      'moves a pending transaction to %s',
      (status) => {
        const original = opened();

        const result = original.complete(status);

        expect(result.isOk() && result.value.status).toBe(status);
        expect(original.status).toBe('PENDING');
      },
    );

    it('marks an approved transaction as approved', () => {
      const approved = opened()
        .complete('APPROVED')
        .unwrapOr(undefined as never);

      expect(approved.isApproved()).toBe(true);
      expect(approved.isPending()).toBe(false);
    });

    it('rejects completing a transaction twice', () => {
      const declined = opened()
        .complete('DECLINED')
        .unwrapOr(undefined as never);

      const result = declined.complete('APPROVED');

      expect(result.isErr() && result.error).toEqual({
        type: 'INVALID_TRANSACTION',
        reason: 'transaction is already DECLINED',
      });
    });
  });
});

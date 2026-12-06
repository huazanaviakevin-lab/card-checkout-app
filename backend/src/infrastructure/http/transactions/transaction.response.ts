import {
  Transaction,
  TransactionFees,
  TransactionStatus,
} from '../../../domain/transaction/transaction';

export class TransactionItemResponse {
  productId: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export class TransactionResponse {
  id: string;
  reference: string;
  status: TransactionStatus;
  customerId: string;
  deliveryId: string;
  items: TransactionItemResponse[];
  subtotal: number;
  baseFee: number;
  deliveryFee: number;
  total: number;
  currency: 'COP';
}

export class FeesResponse implements TransactionFees {
  baseFee: number;
  deliveryFee: number;
  currency: 'COP';
}

export const toTransactionResponse = (
  transaction: Transaction,
): TransactionResponse => ({
  id: transaction.id,
  reference: transaction.reference,
  status: transaction.status,
  customerId: transaction.customerId,
  deliveryId: transaction.deliveryId,
  items: transaction.items.map((item) => ({
    ...item,
    lineTotal: item.unitPrice * item.quantity,
  })),
  subtotal: transaction.subtotal,
  baseFee: transaction.baseFee,
  deliveryFee: transaction.deliveryFee,
  total: transaction.total,
  currency: 'COP',
});

export const toFeesResponse = (fees: TransactionFees): FeesResponse => ({
  baseFee: fees.baseFee,
  deliveryFee: fees.deliveryFee,
  currency: 'COP',
});

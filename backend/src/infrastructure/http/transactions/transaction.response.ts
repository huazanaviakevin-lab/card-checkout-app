import {
  Transaction,
  TransactionFees,
  TransactionStatus,
} from '../../../domain/transaction/transaction';

export class TransactionResponse {
  id: string;
  reference: string;
  status: TransactionStatus;
  productId: string;
  customerId: string;
  deliveryId: string;
  quantity: number;
  unitPrice: number;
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
  productId: transaction.productId,
  customerId: transaction.customerId,
  deliveryId: transaction.deliveryId,
  quantity: transaction.quantity,
  unitPrice: transaction.unitPrice,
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

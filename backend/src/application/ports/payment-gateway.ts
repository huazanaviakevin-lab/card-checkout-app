import { TransactionStatus } from '../../domain/transaction/transaction';

export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');

/** Fees charged on every purchase, injected from configuration. */
export const CHECKOUT_FEES = Symbol('CHECKOUT_FEES');

/**
 * The card is tokenized by the frontend, so the raw card number never
 * reaches this backend: only the provider's token does.
 */
export interface CardPaymentRequest {
  reference: string;
  amountInCents: number;
  customerEmail: string;
  cardToken: string;
  installments: number;
  acceptanceToken: string;
  acceptPersonalAuth: string;
}

export interface PaymentResult {
  id: string;
  status: TransactionStatus;
}

export interface PaymentGateway {
  payWithCard(request: CardPaymentRequest): Promise<PaymentResult>;
  findPayment(id: string): Promise<PaymentResult>;
}

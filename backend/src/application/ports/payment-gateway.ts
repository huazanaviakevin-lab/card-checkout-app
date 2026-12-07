import { TransactionStatus } from '../../domain/transaction/transaction';
export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');
export const CHECKOUT_FEES = Symbol('CHECKOUT_FEES');
export const PAYMENT_PUBLIC_CONFIG = Symbol('PAYMENT_PUBLIC_CONFIG');
export interface PaymentPublicConfig {
  publicKey: string;
  cardTokenUrl: string;
}

export interface AcceptanceTokens {
  acceptanceToken: string;
  termsUrl: string;
  personalDataAuthToken: string;
  personalDataPolicyUrl: string;
}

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
  getAcceptanceTokens(): Promise<AcceptanceTokens>;
}

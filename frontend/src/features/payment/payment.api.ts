import {
  REQUEST_TIMEOUT_MS,
  type HttpClient,
} from '../../shared/api/http-client';
import type { CardData } from '../checkout/card';

export type TransactionStatus =
  'PENDING' | 'APPROVED' | 'DECLINED' | 'VOIDED' | 'ERROR';

/** Single-use tokens the buyer accepts before paying. */
export interface AcceptanceTokens {
  acceptanceToken: string;
  termsUrl: string;
  personalDataAuthToken: string;
  personalDataPolicyUrl: string;
}

export interface PaymentConfig extends AcceptanceTokens {
  publicKey: string;
  cardTokenUrl: string;
}

export interface PaymentTransaction {
  id: string;
  reference: string;
  status: TransactionStatus;
  subtotal: number;
  baseFee: number;
  deliveryFee: number;
  total: number;
}

export interface CustomerInput {
  fullName: string;
  email: string;
  phone: string;
}

export interface DeliveryInput {
  customerId: string;
  address: string;
  city: string;
  department: string;
}

export interface TransactionInput {
  /** Chosen here so the payment can be followed after a refresh. */
  id: string;
  items: { productId: string; quantity: number }[];
  customerId: string;
  deliveryId: string;
  cardToken: string;
  installments: number;
  acceptanceToken: string;
  acceptPersonalAuth: string;
}

/** Port used by the payment thunks; the HTTP adapter is below. */
export interface PaymentApi {
  getConfig(): Promise<PaymentConfig>;
  tokenizeCard(config: PaymentConfig, card: CardData): Promise<string>;
  createCustomer(input: CustomerInput): Promise<{ id: string }>;
  createDelivery(input: DeliveryInput): Promise<{ id: string }>;
  createTransaction(input: TransactionInput): Promise<PaymentTransaction>;
  getTransaction(id: string): Promise<PaymentTransaction>;
}

export const CARD_REJECTED_MESSAGE =
  'No pudimos validar la tarjeta. Revisa los datos e inténtalo de nuevo.';
export const PROVIDER_UNREACHABLE_MESSAGE =
  'No hay conexión con el proveedor de pagos. Inténtalo de nuevo.';

interface TokenResponse {
  data?: { id?: unknown };
}

const toTransaction = (body: PaymentTransaction): PaymentTransaction => ({
  id: body.id,
  reference: body.reference,
  status: body.status,
  subtotal: body.subtotal,
  baseFee: body.baseFee,
  deliveryFee: body.deliveryFee,
  total: body.total,
});

/**
 * The card goes straight from the browser to the payment provider with the
 * public key; our API only ever receives the token.
 */
export const createPaymentApi = (
  http: HttpClient,
  fetchFn: typeof fetch = (...args) => fetch(...args),
): PaymentApi => ({
  getConfig: () => http.get<PaymentConfig>('/payments/config'),

  async tokenizeCard(config, card) {
    let response: Response;
    try {
      response = await fetchFn(config.cardTokenUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.publicKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          number: card.number,
          cvc: card.cvc,
          exp_month: card.expMonth,
          exp_year: card.expYear,
          card_holder: card.holder,
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch {
      throw new Error(PROVIDER_UNREACHABLE_MESSAGE);
    }
    const body = (await response.json().catch(() => ({}))) as TokenResponse;
    const token = body.data?.id;
    if (!response.ok || typeof token !== 'string') {
      throw new Error(CARD_REJECTED_MESSAGE);
    }
    return token;
  },

  createCustomer: (input) => http.post<{ id: string }>('/customers', input),
  createDelivery: (input) => http.post<{ id: string }>('/deliveries', input),
  createTransaction: async (input) =>
    toTransaction(await http.post<PaymentTransaction>('/transactions', input)),
  getTransaction: async (id) =>
    toTransaction(
      await http.get<PaymentTransaction>(
        `/transactions/${encodeURIComponent(id)}`,
      ),
    ),
});

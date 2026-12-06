import type {
  PaymentApi,
  PaymentConfig,
  PaymentTransaction,
} from '../features/payment/payment.api';

export const PAYMENT_CONFIG: PaymentConfig = {
  publicKey: 'pub_test',
  cardTokenUrl: 'https://provider.test/v1/tokens/cards',
  acceptanceToken: 'acceptance-token',
  termsUrl: 'https://provider.test/terms.pdf',
  personalDataAuthToken: 'personal-token',
  personalDataPolicyUrl: 'https://provider.test/data.pdf',
};

export const ACCEPTANCE = {
  acceptanceToken: PAYMENT_CONFIG.acceptanceToken,
  termsUrl: PAYMENT_CONFIG.termsUrl,
  personalDataAuthToken: PAYMENT_CONFIG.personalDataAuthToken,
  personalDataPolicyUrl: PAYMENT_CONFIG.personalDataPolicyUrl,
};

export const transactionWith = (
  status: PaymentTransaction['status'],
): PaymentTransaction => ({
  id: 'tx-1',
  reference: 'tx-1',
  status,
  subtotal: 189900,
  baseFee: 3000,
  deliveryFee: 10000,
  total: 202900,
});

export const fakePaymentApi = (
  overrides: Partial<PaymentApi> = {},
): PaymentApi => ({
  getConfig: jest.fn().mockResolvedValue(PAYMENT_CONFIG),
  tokenizeCard: jest.fn().mockResolvedValue('tok_test_1'),
  createCustomer: jest.fn().mockResolvedValue({ id: 'customer-1' }),
  createDelivery: jest.fn().mockResolvedValue({ id: 'delivery-1' }),
  createTransaction: jest.fn().mockResolvedValue(transactionWith('PENDING')),
  getTransaction: jest.fn().mockResolvedValue(transactionWith('APPROVED')),
  ...overrides,
});

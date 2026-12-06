export type PaymentError = {
  type: 'PAYMENT_PROVIDER_UNAVAILABLE';
  cause: unknown;
};

export const paymentProviderUnavailable = (cause: unknown): PaymentError => ({
  type: 'PAYMENT_PROVIDER_UNAVAILABLE',
  cause,
});

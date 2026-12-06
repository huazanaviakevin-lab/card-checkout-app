import type { HttpClient } from '../../shared/api/http-client';

export interface CheckoutFees {
  baseFee: number;
  deliveryFee: number;
}

/** Port used by the checkout slice; the HTTP adapter is below. */
export interface CheckoutApi {
  getFees(): Promise<CheckoutFees>;
}

export const createCheckoutApi = (http: HttpClient): CheckoutApi => ({
  getFees: async () => {
    const { baseFee, deliveryFee } =
      await http.get<CheckoutFees>('/transactions/fees');
    return { baseFee, deliveryFee };
  },
});

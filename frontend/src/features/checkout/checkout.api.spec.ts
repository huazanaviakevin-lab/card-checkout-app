import type { HttpClient } from '../../shared/api/http-client';
import { createCheckoutApi } from './checkout.api';

describe('createCheckoutApi', () => {
  it('reads the fees from GET /transactions/fees', async () => {
    const http: HttpClient = {
      get: jest
        .fn()
        .mockResolvedValue({
          baseFee: 3000,
          deliveryFee: 10000,
          currency: 'COP',
        }),
    };

    const fees = await createCheckoutApi(http).getFees();

    expect(http.get).toHaveBeenCalledWith('/transactions/fees');
    expect(fees).toEqual({ baseFee: 3000, deliveryFee: 10000 });
  });
});

import { PaymentGateway } from '../ports/payment-gateway';
import { GetPaymentConfigUseCase } from './get-payment-config.use-case';
import {
  FakePaymentGateway,
  TEST_ACCEPTANCE,
} from './transaction.test-helpers';

const publicConfig = {
  publicKey: 'pub_test',
  cardTokenUrl: 'https://provider.test/v1/tokens/cards',
};

describe('GetPaymentConfigUseCase', () => {
  it('joins the public config with fresh acceptance tokens', async () => {
    const gateway = new FakePaymentGateway();
    const getTokens = jest.spyOn(gateway, 'getAcceptanceTokens');
    const useCase = new GetPaymentConfigUseCase(gateway, publicConfig);

    const first = await useCase.execute();
    await useCase.execute();

    expect(first.isOk() && first.value).toEqual({
      ...publicConfig,
      ...TEST_ACCEPTANCE,
    });
    expect(getTokens).toHaveBeenCalledTimes(2);
  });

  it('fails when the provider cannot give the tokens', async () => {
    const cause = new Error('provider down');
    const gateway: PaymentGateway = {
      payWithCard: jest.fn(),
      findPayment: jest.fn(),
      getAcceptanceTokens: jest.fn().mockRejectedValue(cause),
    };

    const result = await new GetPaymentConfigUseCase(
      gateway,
      publicConfig,
    ).execute();

    expect(result.isErr() && result.error).toEqual({
      type: 'PAYMENT_PROVIDER_UNAVAILABLE',
      cause,
    });
  });
});

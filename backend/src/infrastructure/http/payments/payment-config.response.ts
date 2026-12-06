import type { PaymentConfig } from '../../../application/use-cases/get-payment-config.use-case';

export class PaymentConfigResponse { 
  publicKey: string;
  cardTokenUrl: string;
  acceptanceToken: string;
  termsUrl: string;
  personalDataAuthToken: string;
  personalDataPolicyUrl: string;
}

export const toPaymentConfigResponse = (
  config: PaymentConfig,
): PaymentConfigResponse => ({
  publicKey: config.publicKey,
  cardTokenUrl: config.cardTokenUrl,
  acceptanceToken: config.acceptanceToken,
  termsUrl: config.termsUrl,
  personalDataAuthToken: config.personalDataAuthToken,
  personalDataPolicyUrl: config.personalDataPolicyUrl,
});

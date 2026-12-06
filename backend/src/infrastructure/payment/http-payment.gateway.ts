import { Logger } from '@nestjs/common';
import { createHash } from 'crypto';
import {
  AcceptanceTokens,
  CardPaymentRequest,
  PaymentGateway,
  PaymentResult,
} from '../../application/ports/payment-gateway';
import {
  TRANSACTION_STATUSES,
  TransactionStatus,
} from '../../domain/transaction/transaction';
import { PaymentConfig } from '../../config/configuration';

const CURRENCY = 'COP';

interface ProviderTransaction {
  data?: { id?: unknown; status?: unknown };
}

interface ProviderAcceptance {
  acceptance_token?: unknown;
  permalink?: unknown;
}

interface ProviderMerchant {
  data?: {
    presigned_acceptance?: ProviderAcceptance;
    presigned_personal_data_auth?: ProviderAcceptance;
  };
}

const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0;

export class PaymentProviderError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'PaymentProviderError';
  }
}

export const buildIntegritySignature = (
  reference: string,
  amountInCents: number,
  integrityKey: string,
): string =>
  createHash('sha256')
    .update(`${reference}${amountInCents}${CURRENCY}${integrityKey}`)
    .digest('hex');

const isStatus = (value: unknown): value is TransactionStatus =>
  typeof value === 'string' &&
  (TRANSACTION_STATUSES as readonly string[]).includes(value);

export class HttpPaymentGateway implements PaymentGateway {
  private readonly logger = new Logger(HttpPaymentGateway.name);

  constructor(
    private readonly config: PaymentConfig,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  async payWithCard(request: CardPaymentRequest): Promise<PaymentResult> {
    return toPaymentResult(
      await this.call('POST', '/transactions', {
        acceptance_token: request.acceptanceToken,
        accept_personal_auth: request.acceptPersonalAuth,
        amount_in_cents: request.amountInCents,
        currency: CURRENCY,
        signature: buildIntegritySignature(
          request.reference,
          request.amountInCents,
          this.config.integrityKey,
        ),
        customer_email: request.customerEmail,
        reference: request.reference,
        payment_method: {
          type: 'CARD',
          token: request.cardToken,
          installments: request.installments,
        },
      }),
    );
  }

  async findPayment(id: string): Promise<PaymentResult> {
    return toPaymentResult(
      await this.call('GET', `/transactions/${encodeURIComponent(id)}`),
    );
  }

  /** The merchant is found by its public key; the tokens are single use. */
  async getAcceptanceTokens(): Promise<AcceptanceTokens> {
    const payload = (await this.call(
      'GET',
      `/merchants/${encodeURIComponent(this.config.publicKey)}`,
    )) as ProviderMerchant;
    const terms = payload.data?.presigned_acceptance;
    const personalData = payload.data?.presigned_personal_data_auth;
    const values = [
      terms?.acceptance_token,
      terms?.permalink,
      personalData?.acceptance_token,
      personalData?.permalink,
    ];
    if (!values.every(isText)) {
      throw new PaymentProviderError('Unexpected payment provider response');
    }
    const [acceptanceToken, termsUrl, personalDataAuthToken, policyUrl] =
      values;
    return {
      acceptanceToken,
      termsUrl,
      personalDataAuthToken,
      personalDataPolicyUrl: policyUrl,
    };
  }

  private async call(
    method: 'GET' | 'POST',
    path: string,
    body?: unknown,
  ): Promise<unknown> {
    let response: Response;
    try {
      response = await this.fetchFn(`${this.config.apiUrl}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${this.config.privateKey}`,
          'Content-Type': 'application/json',
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(this.config.timeoutMs),
      });
    } catch (cause) {
      this.logger.error(`${method} ${path} failed: ${String(cause)}`);
      throw new PaymentProviderError('Payment provider is unreachable');
    }

    const payload: unknown = await response.json().catch(() => ({}));

    if (!response.ok) {
      this.logger.error(
        `${method} ${path} answered ${response.status}: ${JSON.stringify(payload)}`,
      );
      throw new PaymentProviderError(
        'Payment provider rejected the request',
        response.status,
      );
    }

    return payload;
  }
}

const toPaymentResult = (payload: unknown): PaymentResult => {
  const data = (payload as ProviderTransaction).data;
  if (typeof data?.id !== 'string' || !isStatus(data.status)) {
    throw new PaymentProviderError('Unexpected payment provider response');
  }
  return { id: data.id, status: data.status };
};

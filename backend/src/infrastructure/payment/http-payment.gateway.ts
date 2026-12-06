import { Logger } from '@nestjs/common';
import { createHash } from 'crypto';
import {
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

export class PaymentProviderError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'PaymentProviderError';
  }
}

/** The integrity signature the provider requires to accept a payment. */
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

/** Adapter for the payment provider's REST API (sandbox in this project). */
export class HttpPaymentGateway implements PaymentGateway {
  private readonly logger = new Logger(HttpPaymentGateway.name);

  constructor(
    private readonly config: PaymentConfig,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  payWithCard(request: CardPaymentRequest): Promise<PaymentResult> {
    return this.call('POST', '/transactions', {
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
    });
  }

  findPayment(id: string): Promise<PaymentResult> {
    return this.call('GET', `/transactions/${encodeURIComponent(id)}`);
  }

  private async call(
    method: 'GET' | 'POST',
    path: string,
    body?: unknown,
  ): Promise<PaymentResult> {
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

    const payload = (await response.json().catch(() => ({}))) as
      ProviderTransaction | Record<string, unknown>;

    if (!response.ok) {
      this.logger.error(
        `${method} ${path} answered ${response.status}: ${JSON.stringify(payload)}`,
      );
      throw new PaymentProviderError(
        'Payment provider rejected the request',
        response.status,
      );
    }

    const data = (payload as ProviderTransaction).data;
    if (typeof data?.id !== 'string' || !isStatus(data.status)) {
      throw new PaymentProviderError('Unexpected payment provider response');
    }
    return { id: data.id, status: data.status };
  }
}

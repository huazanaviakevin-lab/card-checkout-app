import { Controller, Get, Header } from '@nestjs/common';
import {
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { GetPaymentConfigUseCase } from '../../../application/use-cases/get-payment-config.use-case';
import { ErrorResponse } from '../utils/error.response';
import { toHttpResponse } from '../utils/http-response';
import { toPaymentHttpException } from './payment-error.mapper';
import {
  PaymentConfigResponse,
  toPaymentConfigResponse,
} from './payment-config.response';

@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly getPaymentConfig: GetPaymentConfigUseCase) {}

  @Get('config')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Data the browser needs before paying',
    description:
      'Returns the public key and URL to tokenize the card, and fresh ' +
      'single-use acceptance tokens with the links to the terms and the ' +
      'personal data policy. Ask for it again before every payment.',
  })
  @ApiServiceUnavailableResponse({ type: ErrorResponse })
  async config(): Promise<PaymentConfigResponse> {
    return toHttpResponse(
      await this.getPaymentConfig.execute(),
      toPaymentConfigResponse,
      toPaymentHttpException,
    );
  }
}

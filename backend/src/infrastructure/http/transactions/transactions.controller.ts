import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CHECKOUT_FEES } from '../../../application/ports/payment-gateway';
import { CreateTransactionUseCase } from '../../../application/use-cases/create-transaction.use-case';
import { GetTransactionByIdUseCase } from '../../../application/use-cases/get-transaction-by-id.use-case';
import type { TransactionFees } from '../../../domain/transaction/transaction';
import { ErrorResponse } from '../utils/error.response';
import { toHttpResponse, UUID_V4_PIPE } from '../utils/http-response';
import { CreateTransactionDto } from './create-transaction.dto';
import { toTransactionHttpException } from './transaction-error.mapper';
import {
  toFeesResponse,
  toTransactionResponse,
  type FeesResponse,
  type TransactionResponse,
} from './transaction.response';

@ApiTags('Transactions')
@Controller('transactions')
export class TransactionsController {
  constructor(
    private readonly createTransaction: CreateTransactionUseCase,
    private readonly getTransactionById: GetTransactionByIdUseCase,
    @Inject(CHECKOUT_FEES) private readonly fees: TransactionFees,
  ) {}

  /** Fees shown in the payment summary before paying. */
  @Get('fees')
  @ApiOperation({ summary: 'Fees added to every purchase (COP)' })
  getFees(): FeesResponse {
    return toFeesResponse(this.fees);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a transaction and charge the tokenized card',
    description:
      'Creates the transaction in PENDING and sends the payment to the ' +
      'provider. If the provider fails, the transaction ends in ERROR. ' +
      'Poll GET /transactions/{id} until the status is final.',
  })
  @ApiBadRequestResponse({ type: ErrorResponse })
  @ApiNotFoundResponse({
    type: ErrorResponse,
    description: 'The product, customer or delivery does not exist',
  })
  @ApiConflictResponse({
    type: ErrorResponse,
    description: 'Not enough stock',
  })
  async create(
    @Body() body: CreateTransactionDto,
  ): Promise<TransactionResponse> {
    return toHttpResponse(
      await this.createTransaction.execute(body),
      toTransactionResponse,
      toTransactionHttpException,
    );
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get a transaction',
    description:
      'While the transaction is PENDING, asks the provider for the latest ' +
      'status. When it is APPROVED, the stock is updated and the delivery ' +
      'is assigned.',
  })
  @ApiBadRequestResponse({ type: ErrorResponse, description: 'Invalid id' })
  @ApiNotFoundResponse({ type: ErrorResponse })
  async findOne(
    @Param('id', UUID_V4_PIPE) id: string,
  ): Promise<TransactionResponse> {
    return toHttpResponse(
      await this.getTransactionById.execute(id),
      toTransactionResponse,
      toTransactionHttpException,
    );
  }
}

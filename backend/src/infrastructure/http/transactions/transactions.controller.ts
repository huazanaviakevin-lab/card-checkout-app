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
import { CHECKOUT_FEES } from '../../../application/ports/payment-gateway';
import { CreateTransactionUseCase } from '../../../application/use-cases/create-transaction.use-case';
import { GetTransactionByIdUseCase } from '../../../application/use-cases/get-transaction-by-id.use-case';
import type { TransactionFees } from '../../../domain/transaction/transaction';
import { toHttpResponse, UUID_V4_PIPE } from '../utils/http-response';
import { CreateTransactionDto } from './create-transaction.dto';
import { toTransactionHttpException } from './transaction-error.mapper';
import {
  toFeesResponse,
  toTransactionResponse,
  type FeesResponse,
  type TransactionResponse,
} from './transaction.response';

@Controller('transactions')
export class TransactionsController {
  constructor(
    private readonly createTransaction: CreateTransactionUseCase,
    private readonly getTransactionById: GetTransactionByIdUseCase,
    @Inject(CHECKOUT_FEES) private readonly fees: TransactionFees,
  ) {}

  /** Fees shown in the payment summary before paying. */
  @Get('fees')
  getFees(): FeesResponse {
    return toFeesResponse(this.fees);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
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

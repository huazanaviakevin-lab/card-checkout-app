import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CreateCustomerUseCase } from '../../../application/use-cases/create-customer.use-case';
import { GetCustomerByIdUseCase } from '../../../application/use-cases/get-customer-by-id.use-case';
import { ErrorResponse } from '../utils/error.response';
import { toHttpResponse, UUID_V4_PIPE } from '../utils/http-response';
import { CreateCustomerDto } from './create-customer.dto';
import { toCustomerHttpException } from './customer-error.mapper';
import {
  CustomerResponse,
  toCustomerResponse,
  toMaskedCustomerResponse,
} from './customer.response';

@ApiTags('Customers')
@Controller('customers')
export class CustomersController {
  constructor(
    private readonly createCustomer: CreateCustomerUseCase,
    private readonly getCustomerById: GetCustomerByIdUseCase,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create the customer who is buying' })
  @ApiBadRequestResponse({ type: ErrorResponse })
  async create(@Body() body: CreateCustomerDto): Promise<CustomerResponse> {
    return toHttpResponse(
      await this.createCustomer.execute(body),
      toCustomerResponse,
      toCustomerHttpException,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a customer (email and phone masked)' })
  @ApiBadRequestResponse({ type: ErrorResponse, description: 'Invalid id' })
  @ApiNotFoundResponse({ type: ErrorResponse })
  async findOne(
    @Param('id', UUID_V4_PIPE) id: string,
  ): Promise<CustomerResponse> {
    return toHttpResponse(
      await this.getCustomerById.execute(id),
      toMaskedCustomerResponse,
      toCustomerHttpException,
    );
  }
}

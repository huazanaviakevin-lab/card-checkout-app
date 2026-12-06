import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { CreateCustomerUseCase } from '../../../application/use-cases/create-customer.use-case';
import { GetCustomerByIdUseCase } from '../../../application/use-cases/get-customer-by-id.use-case';
import { CreateCustomerDto } from './create-customer.dto';
import { toCustomerHttpException } from './customer-error.mapper';
import {
  CustomerResponse,
  toCustomerResponse,
  toMaskedCustomerResponse,
} from './customer.response';

@Controller('customers')
export class CustomersController {
  constructor(
    private readonly createCustomer: CreateCustomerUseCase,
    private readonly getCustomerById: GetCustomerByIdUseCase,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() body: CreateCustomerDto): Promise<CustomerResponse> {
    const result = await this.createCustomer.execute(body);
    return result.match({
      ok: toCustomerResponse,
      err: (error) => {
        throw toCustomerHttpException(error);
      },
    });
  }

  @Get(':id')
  async findOne(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ): Promise<CustomerResponse> {
    const result = await this.getCustomerById.execute(id);
    return result.match({
      ok: toMaskedCustomerResponse,
      err: (error) => {
        throw toCustomerHttpException(error);
      },
    });
  }
}

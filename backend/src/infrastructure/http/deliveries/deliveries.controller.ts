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
import { CreateDeliveryUseCase } from '../../../application/use-cases/create-delivery.use-case';
import { GetDeliveryByIdUseCase } from '../../../application/use-cases/get-delivery-by-id.use-case';
import { ErrorResponse } from '../utils/error.response';
import { toHttpResponse, UUID_V4_PIPE } from '../utils/http-response';
import { CreateDeliveryDto } from './create-delivery.dto';
import { toDeliveryHttpException } from './delivery-error.mapper';
import { DeliveryResponse, toDeliveryResponse } from './delivery.response';

@ApiTags('Deliveries')
@Controller('deliveries')
export class DeliveriesController {
  constructor(
    private readonly createDelivery: CreateDeliveryUseCase,
    private readonly getDeliveryById: GetDeliveryByIdUseCase,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create the delivery address of a customer' })
  @ApiBadRequestResponse({ type: ErrorResponse })
  @ApiNotFoundResponse({
    type: ErrorResponse,
    description: 'The customer does not exist',
  })
  async create(@Body() body: CreateDeliveryDto): Promise<DeliveryResponse> {
    return toHttpResponse(
      await this.createDelivery.execute(body),
      toDeliveryResponse,
      toDeliveryHttpException,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a delivery' })
  @ApiBadRequestResponse({ type: ErrorResponse, description: 'Invalid id' })
  @ApiNotFoundResponse({ type: ErrorResponse })
  async findOne(
    @Param('id', UUID_V4_PIPE) id: string,
  ): Promise<DeliveryResponse> {
    return toHttpResponse(
      await this.getDeliveryById.execute(id),
      toDeliveryResponse,
      toDeliveryHttpException,
    );
  }
}

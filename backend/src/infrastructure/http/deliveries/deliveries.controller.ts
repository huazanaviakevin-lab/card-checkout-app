import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { CreateDeliveryUseCase } from '../../../application/use-cases/create-delivery.use-case';
import { GetDeliveryByIdUseCase } from '../../../application/use-cases/get-delivery-by-id.use-case';
import { toHttpResponse, UUID_V4_PIPE } from '../utils/http-response';
import { CreateDeliveryDto } from './create-delivery.dto';
import { toDeliveryHttpException } from './delivery-error.mapper';
import { DeliveryResponse, toDeliveryResponse } from './delivery.response';

@Controller('deliveries')
export class DeliveriesController {
  constructor(
    private readonly createDelivery: CreateDeliveryUseCase,
    private readonly getDeliveryById: GetDeliveryByIdUseCase,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() body: CreateDeliveryDto): Promise<DeliveryResponse> {
    return toHttpResponse(
      await this.createDelivery.execute(body),
      toDeliveryResponse,
      toDeliveryHttpException,
    );
  }

  @Get(':id')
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

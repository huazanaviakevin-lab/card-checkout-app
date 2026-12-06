import { Controller, Get, Param } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { GetProductByIdUseCase } from '../../../application/use-cases/get-product-by-id.use-case';
import { GetProductsUseCase } from '../../../application/use-cases/get-products.use-case';
import { ErrorResponse } from '../utils/error.response';
import { toHttpResponse, UUID_V4_PIPE } from '../utils/http-response';
import { toProductHttpException } from './product-error.mapper';
import { ProductResponse, toProductResponse } from './product.response';

/** HTTP adapter: only translates requests and results, no business logic. */
@ApiTags('Products')
@Controller('products')
export class ProductsController {
  constructor(
    private readonly getProducts: GetProductsUseCase,
    private readonly getProductById: GetProductByIdUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List the products with their stock' })
  async findAll(): Promise<ProductResponse[]> {
    return toHttpResponse(
      await this.getProducts.execute(),
      (products) => products.map(toProductResponse),
      toProductHttpException,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one product' })
  @ApiBadRequestResponse({ type: ErrorResponse, description: 'Invalid id' })
  @ApiNotFoundResponse({ type: ErrorResponse })
  async findOne(
    @Param('id', UUID_V4_PIPE) id: string,
  ): Promise<ProductResponse> {
    return toHttpResponse(
      await this.getProductById.execute(id),
      toProductResponse,
      toProductHttpException,
    );
  }
}

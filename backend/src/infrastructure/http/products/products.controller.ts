import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { GetProductByIdUseCase } from '../../../application/use-cases/get-product-by-id.use-case';
import { GetProductsUseCase } from '../../../application/use-cases/get-products.use-case';
import { toProductHttpException } from './product-error.mapper';
import { ProductResponse, toProductResponse } from './product.response';

/** HTTP adapter: only translates requests and results, no business logic. */
@Controller('products')
export class ProductsController {
  constructor(
    private readonly getProducts: GetProductsUseCase,
    private readonly getProductById: GetProductByIdUseCase,
  ) {}

  @Get()
  async findAll(): Promise<ProductResponse[]> {
    const result = await this.getProducts.execute();
    return result.match({
      ok: (products) => products.map(toProductResponse),
      err: (error) => {
        throw toProductHttpException(error);
      },
    });
  }

  @Get(':id')
  async findOne(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ): Promise<ProductResponse> {
    const result = await this.getProductById.execute(id);
    return result.match({
      ok: toProductResponse,
      err: (error) => {
        throw toProductHttpException(error);
      },
    });
  }
}

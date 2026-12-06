import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProductRepository } from '../../../application/ports/product.repository';
import { Product } from '../../../domain/product/product';
import { ProductImage } from '../../../domain/product/product-image';
import { ProductOrmEntity } from '../entities/product.orm-entity';
import { toDomainProduct } from './product.mapper';
@Injectable()
export class TypeOrmProductRepository implements ProductRepository {
  constructor(
    @InjectRepository(ProductOrmEntity)
    private readonly repository: Repository<ProductOrmEntity>,
  ) {}

  async findAll(): Promise<Product[]> {
    const rows = await this.repository.find({ order: { name: 'ASC' } });
    return rows.map(toDomainProduct);
  }

  async findById(id: string): Promise<Product | null> {
    const row = await this.repository.findOneBy({ id });
    return row ? toDomainProduct(row) : null;
  }

  async findImage(productId: string): Promise<ProductImage | null> {
    const row = await this.repository.findOne({
      where: { id: productId },
      select: { id: true, image: true, imageMimeType: true },
    });
    return row
      ? {
          mimeType: row.imageMimeType,
          content: Buffer.from(row.image, 'base64'),
        }
      : null;
  }

  async decreaseStock(id: string, quantity: number): Promise<boolean> {
    const result = await this.repository
      .createQueryBuilder()
      .update(ProductOrmEntity)
      .set({ stock: () => 'stock - :quantity' })
      .where('id = :id AND stock >= :quantity', { id, quantity })
      .execute();
    return (result.affected ?? 0) > 0;
  }
}

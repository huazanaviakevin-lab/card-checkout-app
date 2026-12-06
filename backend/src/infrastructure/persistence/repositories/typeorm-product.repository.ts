import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProductRepository } from '../../../application/ports/product.repository';
import { Product } from '../../../domain/product/product';
import { ProductOrmEntity } from '../entities/product.orm-entity';
import { toDomainProduct } from './product.mapper';

/** Adapter: implements the ProductRepository port with TypeORM + PostgreSQL. */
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
}

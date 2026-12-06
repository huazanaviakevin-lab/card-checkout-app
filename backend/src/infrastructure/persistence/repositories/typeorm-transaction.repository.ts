import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TransactionRepository } from '../../../application/ports/transaction.repository';
import { Transaction } from '../../../domain/transaction/transaction';
import { TransactionItemOrmEntity } from '../entities/transaction-item.orm-entity';
import { TransactionOrmEntity } from '../entities/transaction.orm-entity';
import {
  toDomainTransaction,
  toTransactionItemRows,
  toTransactionRow,
} from './transaction.mapper';

@Injectable()
export class TypeOrmTransactionRepository implements TransactionRepository {
  constructor(
    @InjectRepository(TransactionOrmEntity)
    private readonly repository: Repository<TransactionOrmEntity>,
  ) {}

  /** Stores the transaction and its items together, or nothing. */
  async save(transaction: Transaction): Promise<void> {
    await this.repository.manager.transaction(async (manager) => {
      await manager.insert(TransactionOrmEntity, toTransactionRow(transaction));
      await manager.insert(
        TransactionItemOrmEntity,
        toTransactionItemRows(transaction),
      );
    });
  }

  async update(transaction: Transaction): Promise<void> {
    await this.repository.update(
      { id: transaction.id },
      {
        status: transaction.status,
        providerTransactionId: transaction.providerTransactionId,
      },
    );
  }

  async findById(id: string): Promise<Transaction | null> {
    const row = await this.repository.findOne({
      where: { id },
      relations: { items: true },
      order: { items: { productId: 'ASC' } },
    });
    return row ? toDomainTransaction(row) : null;
  }
}

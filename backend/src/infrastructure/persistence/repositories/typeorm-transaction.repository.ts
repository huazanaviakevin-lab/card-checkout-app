import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TransactionRepository } from '../../../application/ports/transaction.repository';
import { Transaction } from '../../../domain/transaction/transaction';
import { TransactionOrmEntity } from '../entities/transaction.orm-entity';
import { toDomainTransaction, toTransactionRow } from './transaction.mapper';

@Injectable()
export class TypeOrmTransactionRepository implements TransactionRepository {
  constructor(
    @InjectRepository(TransactionOrmEntity)
    private readonly repository: Repository<TransactionOrmEntity>,
  ) {}

  async save(transaction: Transaction): Promise<void> {
    await this.repository.insert(toTransactionRow(transaction));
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
    const row = await this.repository.findOneBy({ id });
    return row ? toDomainTransaction(row) : null;
  }
}

import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { TransactionStatus } from '../../../domain/transaction/transaction';
import { CustomerOrmEntity } from './customer.orm-entity';
import { DeliveryOrmEntity } from './delivery.orm-entity';
import { TransactionItemOrmEntity } from './transaction-item.orm-entity';

@Entity({ name: 'transactions' })
@Check(
  'CHK_transactions_total',
  '"total" = "subtotal" + "base_fee" + "delivery_fee"',
)
@Check(
  'CHK_transactions_status',
  `"status" IN ('PENDING', 'APPROVED', 'DECLINED', 'VOIDED', 'ERROR')`,
)
export class TransactionOrmEntity {
  @PrimaryColumn('uuid', { primaryKeyConstraintName: 'PK_transactions_id' })
  id: string;

  @Index('IDX_transactions_customer_id')
  @Column({ name: 'customer_id', type: 'uuid' })
  customerId: string;

  @ManyToOne(() => CustomerOrmEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'customer_id',
    foreignKeyConstraintName: 'FK_transactions_customer_id',
  })
  customer?: CustomerOrmEntity;

  @Index('IDX_transactions_delivery_id')
  @Column({ name: 'delivery_id', type: 'uuid' })
  deliveryId: string;

  @ManyToOne(() => DeliveryOrmEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'delivery_id',
    foreignKeyConstraintName: 'FK_transactions_delivery_id',
  })
  delivery?: DeliveryOrmEntity;

  @OneToMany(() => TransactionItemOrmEntity, (item) => item.transaction)
  items?: TransactionItemOrmEntity[];

  @Column({ type: 'integer' })
  subtotal: number;

  @Column({ name: 'base_fee', type: 'integer' })
  baseFee: number;

  @Column({ name: 'delivery_fee', type: 'integer' })
  deliveryFee: number;

  @Column({ type: 'integer' })
  total: number;

  @Column({ type: 'varchar', length: 20 })
  status: TransactionStatus;

  @Column({
    name: 'provider_transaction_id',
    type: 'varchar',
    length: 64,
    nullable: true,
  })
  providerTransactionId: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}

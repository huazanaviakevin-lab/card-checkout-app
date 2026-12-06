import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { TransactionStatus } from '../../../domain/transaction/transaction';
import { CustomerOrmEntity } from './customer.orm-entity';
import { DeliveryOrmEntity } from './delivery.orm-entity';
import { ProductOrmEntity } from './product.orm-entity';

@Entity({ name: 'transactions' })
@Check('CHK_transactions_quantity_positive', '"quantity" > 0')
@Check(
  'CHK_transactions_total',
  '"total" = "unit_price" * "quantity" + "base_fee" + "delivery_fee"',
)
@Check(
  'CHK_transactions_status',
  `"status" IN ('PENDING', 'APPROVED', 'DECLINED', 'VOIDED', 'ERROR')`,
)
export class TransactionOrmEntity {
  @PrimaryColumn('uuid', { primaryKeyConstraintName: 'PK_transactions_id' })
  id: string;

  @Index('IDX_transactions_product_id')
  @Column({ name: 'product_id', type: 'uuid' })
  productId: string;

  @ManyToOne(() => ProductOrmEntity, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'product_id',
    foreignKeyConstraintName: 'FK_transactions_product_id',
  })
  product?: ProductOrmEntity;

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

  @Column({ type: 'integer' })
  quantity: number;

  @Column({ name: 'unit_price', type: 'integer' })
  unitPrice: number;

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

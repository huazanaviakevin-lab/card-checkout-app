import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { ProductOrmEntity } from './product.orm-entity';
import { TransactionOrmEntity } from './transaction.orm-entity';

@Entity({ name: 'transaction_items' })
@Check('CHK_transaction_items_quantity_positive', '"quantity" > 0')
@Check('CHK_transaction_items_unit_price_positive', '"unit_price" > 0')
export class TransactionItemOrmEntity {
  @PrimaryColumn({
    name: 'transaction_id',
    type: 'uuid',
    primaryKeyConstraintName: 'PK_transaction_items',
  })
  transactionId: string;

  @ManyToOne(() => TransactionOrmEntity, (transaction) => transaction.items, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'transaction_id',
    foreignKeyConstraintName: 'FK_transaction_items_transaction_id',
  })
  transaction?: TransactionOrmEntity;

  @Index('IDX_transaction_items_product_id')
  @PrimaryColumn({
    name: 'product_id',
    type: 'uuid',
    primaryKeyConstraintName: 'PK_transaction_items',
  })
  productId: string;

  @ManyToOne(() => ProductOrmEntity, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'product_id',
    foreignKeyConstraintName: 'FK_transaction_items_product_id',
  })
  product?: ProductOrmEntity;

  @Column({ type: 'integer' })
  quantity: number;

  @Column({ name: 'unit_price', type: 'integer' })
  unitPrice: number;
}

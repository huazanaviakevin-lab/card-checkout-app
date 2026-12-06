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
import type { DeliveryStatus } from '../../../domain/delivery/delivery';
import { CustomerOrmEntity } from './customer.orm-entity';

@Entity({ name: 'deliveries' })
@Check('CHK_deliveries_status', `"status" IN ('PENDING', 'ASSIGNED')`)
export class DeliveryOrmEntity {
  @PrimaryColumn('uuid', { primaryKeyConstraintName: 'PK_deliveries_id' })
  id: string;

  @Index('IDX_deliveries_customer_id')
  @Column({ name: 'customer_id', type: 'uuid' })
  customerId: string;

  @ManyToOne(() => CustomerOrmEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'customer_id',
    foreignKeyConstraintName: 'FK_deliveries_customer_id',
  })
  customer?: CustomerOrmEntity;

  @Column({ type: 'varchar', length: 200 })
  address: string;

  @Column({ type: 'varchar', length: 80 })
  city: string;

  @Column({ type: 'varchar', length: 80 })
  department: string;

  @Column({ type: 'varchar', length: 20, default: 'PENDING' })
  status: DeliveryStatus;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}

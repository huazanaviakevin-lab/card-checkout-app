import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateTransactionsTable1796575352480 implements MigrationInterface {
  name = 'CreateTransactionsTable1796575352480';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "transactions" ("id" uuid NOT NULL, "product_id" uuid NOT NULL, "customer_id" uuid NOT NULL, "delivery_id" uuid NOT NULL, "quantity" integer NOT NULL, "unit_price" integer NOT NULL, "base_fee" integer NOT NULL, "delivery_fee" integer NOT NULL, "total" integer NOT NULL, "status" character varying(20) NOT NULL, "provider_transaction_id" character varying(64), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "CHK_transactions_status" CHECK ("status" IN ('PENDING', 'APPROVED', 'DECLINED', 'VOIDED', 'ERROR')), CONSTRAINT "CHK_transactions_total" CHECK ("total" = "unit_price" * "quantity" + "base_fee" + "delivery_fee"), CONSTRAINT "CHK_transactions_quantity_positive" CHECK ("quantity" > 0), CONSTRAINT "PK_transactions_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_transactions_product_id" ON "transactions"  ("product_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_transactions_customer_id" ON "transactions"  ("customer_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_transactions_delivery_id" ON "transactions"  ("delivery_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "deliveries" ADD "status" character varying(20) NOT NULL DEFAULT 'PENDING'`,
    );
    await queryRunner.query(
      `ALTER TABLE "deliveries" ADD CONSTRAINT "CHK_deliveries_status" CHECK ("status" IN ('PENDING', 'ASSIGNED'))`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "FK_transactions_product_id" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "FK_transactions_customer_id" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "FK_transactions_delivery_id" FOREIGN KEY ("delivery_id") REFERENCES "deliveries"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "FK_transactions_delivery_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "FK_transactions_customer_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "FK_transactions_product_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "deliveries" DROP CONSTRAINT "CHK_deliveries_status"`,
    );
    await queryRunner.query(`ALTER TABLE "deliveries" DROP COLUMN "status"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_transactions_delivery_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_transactions_customer_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_transactions_product_id"`,
    );
    await queryRunner.query(`DROP TABLE "transactions"`);
  }
}

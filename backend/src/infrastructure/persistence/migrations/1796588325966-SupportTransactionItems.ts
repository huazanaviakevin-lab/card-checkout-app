import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * A transaction can hold several products. Each existing transaction moves
 * its product, quantity and unit price into one row of transaction_items,
 * and keeps the amount of its products in the new subtotal column.
 */
export class SupportTransactionItems1796588325966 implements MigrationInterface {
  name = 'SupportTransactionItems1796588325966';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "transaction_items" ("transaction_id" uuid NOT NULL, "product_id" uuid NOT NULL, "quantity" integer NOT NULL, "unit_price" integer NOT NULL, CONSTRAINT "CHK_transaction_items_unit_price_positive" CHECK ("unit_price" > 0), CONSTRAINT "CHK_transaction_items_quantity_positive" CHECK ("quantity" > 0), CONSTRAINT "PK_transaction_items" PRIMARY KEY ("transaction_id", "product_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_transaction_items_product_id" ON "transaction_items"  ("product_id") `,
    );
    await queryRunner.query(
      `INSERT INTO "transaction_items" ("transaction_id", "product_id", "quantity", "unit_price") SELECT "id", "product_id", "quantity", "unit_price" FROM "transactions"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD "subtotal" integer`,
    );
    await queryRunner.query(
      `UPDATE "transactions" SET "subtotal" = "unit_price" * "quantity"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ALTER COLUMN "subtotal" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "CHK_transactions_total"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "CHK_transactions_total" CHECK ("total" = "subtotal" + "base_fee" + "delivery_fee")`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "FK_transactions_product_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_transactions_product_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "CHK_transactions_quantity_positive"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP COLUMN "product_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP COLUMN "quantity"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP COLUMN "unit_price"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transaction_items" ADD CONSTRAINT "FK_transaction_items_transaction_id" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transaction_items" ADD CONSTRAINT "FK_transaction_items_product_id" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }
  
  public async down(queryRunner: QueryRunner): Promise<void> {
    const [{ count }] = (await queryRunner.query(
      `SELECT COUNT(*)::int AS "count" FROM (SELECT 1 FROM "transaction_items" GROUP BY "transaction_id" HAVING COUNT(*) > 1) AS "multi"`,
    )) as { count: number }[];
    if (count > 0) {
      throw new Error(
        `Cannot revert: ${count} transactions have more than one product`,
      );
    }

    await queryRunner.query(
      `ALTER TABLE "transaction_items" DROP CONSTRAINT "FK_transaction_items_product_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transaction_items" DROP CONSTRAINT "FK_transaction_items_transaction_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD "unit_price" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD "quantity" integer`,
    );
    await queryRunner.query(`ALTER TABLE "transactions" ADD "product_id" uuid`);
    await queryRunner.query(
      `UPDATE "transactions" AS t SET "product_id" = i."product_id", "quantity" = i."quantity", "unit_price" = i."unit_price" FROM "transaction_items" AS i WHERE i."transaction_id" = t."id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ALTER COLUMN "unit_price" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ALTER COLUMN "quantity" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ALTER COLUMN "product_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "CHK_transactions_total"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "CHK_transactions_total" CHECK ("total" = "unit_price" * "quantity" + "base_fee" + "delivery_fee")`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP COLUMN "subtotal"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_transaction_items_product_id"`,
    );
    await queryRunner.query(`DROP TABLE "transaction_items"`);
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "CHK_transactions_quantity_positive" CHECK ("quantity" > 0)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_transactions_product_id" ON "transactions"  ("product_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "FK_transactions_product_id" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }
}

import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateDeliveriesTable1796571528505 implements MigrationInterface {
  name = 'CreateDeliveriesTable1796571528505';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "deliveries" ("id" uuid NOT NULL, "customer_id" uuid NOT NULL, "address" character varying(200) NOT NULL, "city" character varying(80) NOT NULL, "department" character varying(80) NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_deliveries_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_deliveries_customer_id" ON "deliveries"  ("customer_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "deliveries" ADD CONSTRAINT "FK_deliveries_customer_id" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "deliveries" DROP CONSTRAINT "FK_deliveries_customer_id"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_deliveries_customer_id"`);
    await queryRunner.query(`DROP TABLE "deliveries"`);
  }
}

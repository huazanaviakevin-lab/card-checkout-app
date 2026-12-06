import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateProductsTable1765000000000 implements MigrationInterface {
  name = 'CreateProductsTable1765000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "products" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "name" character varying(120) NOT NULL,
        "description" text NOT NULL,
        "price" integer NOT NULL,
        "stock" integer NOT NULL,
        "image_url" character varying(255) NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_products_id" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_products_price_positive" CHECK ("price" > 0),
        CONSTRAINT "CHK_products_stock_non_negative" CHECK ("stock" >= 0)
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "products"`);
  }
}

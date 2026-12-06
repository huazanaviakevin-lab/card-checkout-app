import { MigrationInterface, QueryRunner } from 'typeorm';

export class StoreProductImageAsBase641796580764861 implements MigrationInterface {
  name = 'StoreProductImageAsBase641796580764861';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "products" ADD "image" text`);
    await queryRunner.query(
      `ALTER TABLE "products" ADD "image_mime_type" character varying(50)`,
    );
    // Rows that already hold a data URL keep their image; the rest stay
    // empty until `npm run seed` loads the image files.
    await queryRunner.query(`
      UPDATE "products" SET
        "image" = COALESCE(substring("image_url" from '^data:[^;]+;base64,(.*)$'), ''),
        "image_mime_type" = COALESCE(substring("image_url" from '^data:([^;]+);base64,'), 'image/webp')
    `);
    await queryRunner.query(
      `ALTER TABLE "products" ALTER COLUMN "image" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "products" ALTER COLUMN "image_mime_type" SET NOT NULL`,
    );
    await queryRunner.query(`ALTER TABLE "products" DROP COLUMN "image_url"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "products" ADD "image_url" character varying(255) NOT NULL DEFAULT ''`,
    );
    await queryRunner.query(
      `ALTER TABLE "products" ALTER COLUMN "image_url" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "products" DROP COLUMN "image_mime_type"`,
    );
    await queryRunner.query(`ALTER TABLE "products" DROP COLUMN "image"`);
  }
}

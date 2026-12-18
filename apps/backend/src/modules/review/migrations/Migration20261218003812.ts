import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261218003812 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "review" drop constraint if exists "review_order_id_product_id_unique";`);
    this.addSql(`alter table if exists "review" add column if not exists "product_title" text null, add column if not exists "rejection_reason" text null;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_review_order_id_product_id_unique" ON "review" ("order_id", "product_id") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop index if exists "IDX_review_order_id_product_id_unique";`);
    this.addSql(`alter table if exists "review" drop column if exists "product_title", drop column if exists "rejection_reason";`);
  }

}

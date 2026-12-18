import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261218010621 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "reminder_optout" drop constraint if exists "reminder_optout_email_unique";`);
    this.addSql(`create table if not exists "reminder_optout" ("id" text not null, "email" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "reminder_optout_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_reminder_optout_email_unique" ON "reminder_optout" ("email") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_reminder_optout_deleted_at" ON "reminder_optout" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "reminder_optout" cascade;`);
  }

}

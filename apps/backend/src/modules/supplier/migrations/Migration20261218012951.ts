import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261218012951 extends Migration {

  override async up(): Promise<void> {
    // Connecteur CJ retiré (SLZ-14) : un ancien fournisseur CJ est désactivé avant de perdre son mode de
    // transmission, pour qu'aucune commande ne parte par e-mail à une adresse qui n'attend pas de bon de commande.
    this.addSql(`update "supplier" set "active" = false where "integration" = 'cj';`);
    this.addSql(`alter table if exists "supplier" drop column if exists "integration", drop column if exists "logistic_name";`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "supplier" add column if not exists "integration" text check ("integration" in ('email', 'cj')) not null default 'email', add column if not exists "logistic_name" text null;`);
  }

}

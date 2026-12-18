import { model } from "@medusajs/framework/utils"

// Facture émise : numéro chronologique sans trou par année (SZ-2026-000001), une par commande, jamais modifiée.
// data = instantané complet (vendeur, client, lignes, TVA, totaux) : le PDF est regénéré à l'identique.
const Invoice = model.define("invoice", {
  id: model.id({ prefix: "inv" }).primaryKey(),
  order_id: model.text().unique(),
  number: model.text().unique(),
  year: model.number(),
  seq: model.number(),
  issued_at: model.dateTime(),
  data: model.json(),
}).indexes([{ on: ["year", "seq"], unique: true }])

export default Invoice

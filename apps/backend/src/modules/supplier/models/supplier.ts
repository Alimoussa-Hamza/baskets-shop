import { model } from "@medusajs/framework/utils"
import SupplierOrder from "./supplier-order"
import SupplierVariant from "./supplier-variant"

const Supplier = model.define("supplier", {
  id: model.id({ prefix: "sup" }).primaryKey(),
  name: model.text(),
  country: model.text(),
  email: model.text(),
  vat_number: model.text().nullable(),
  lead_time_days: model.number().default(5),
  ships_from_eu: model.boolean().default(true),
  written_agreement_ref: model.text().nullable(),
  // Les commandes sont transmises par bon de commande envoyé à `email` (connecteur CJ retiré le 18/12/2026)
  active: model.boolean().default(true),
  orders: model.hasMany(() => SupplierOrder, { mappedBy: "supplier" }),
  variants: model.hasMany(() => SupplierVariant, { mappedBy: "supplier" }),
})

export default Supplier

import { model } from "@medusajs/framework/utils"

// Avis client (SLZ-6) : déposé depuis le lien personnel reçu après livraison, donc toujours lié à une commande
// (« achat vérifié »). Publié seulement après relecture ; un refus porte toujours un motif (charte des avis).
const Review = model.define("review", {
  id: model.id({ prefix: "rev" }).primaryKey(),
  product_id: model.text().index("IDX_review_product_id"),
  product_title: model.text().nullable(), // titre au moment de l'avis, pour la modération
  rating: model.number(),
  title: model.text().nullable(),
  body: model.text(),
  author_name: model.text(),
  verified_purchase: model.boolean().default(false),
  order_id: model.text().nullable(),
  status: model.enum(["pending", "approved", "rejected"]).default("pending"),
  rejection_reason: model.text().nullable(),
  moderated_at: model.dateTime().nullable(),
}).indexes([{ on: ["order_id", "product_id"], unique: true }])

export default Review

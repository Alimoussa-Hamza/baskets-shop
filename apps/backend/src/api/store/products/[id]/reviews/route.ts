import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { REVIEW_MODULE } from "../../../../../modules/review"
import type ReviewModuleService from "../../../../../modules/review/service"
import { ratingSummary } from "../../../../../lib/reviews"

// Avis publiés d'un produit (les plus récents d'abord) et note moyenne. Jamais l'e-mail ni la commande.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const svc: ReviewModuleService = req.scope.resolve(REVIEW_MODULE)
  const rows = await svc.listReviews({ product_id: req.params.id, status: "approved" }, { order: { created_at: "DESC" }, take: 200 })
  res.json({
    summary: ratingSummary(rows.map((r) => r.rating)),
    reviews: rows.slice(0, 50).map((r) => ({ id: r.id, rating: r.rating, title: r.title, body: r.body, author_name: r.author_name, verified_purchase: r.verified_purchase, created_at: r.created_at, published_at: r.moderated_at })),
  })
}

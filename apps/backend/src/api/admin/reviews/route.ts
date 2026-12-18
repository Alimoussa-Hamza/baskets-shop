import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { REVIEW_MODULE } from "../../../modules/review"
import type ReviewModuleService from "../../../modules/review/service"
import { REJECTION_REASONS } from "../../../lib/reviews"

// File de modération : avis par statut (à relire par défaut), les plus anciens d'abord pour « à relire ».
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const status = ["pending", "approved", "rejected"].includes(String(req.query.status)) ? String(req.query.status) : "pending"
  const svc: ReviewModuleService = req.scope.resolve(REVIEW_MODULE)
  const [rows, count] = await svc.listAndCountReviews({ status: status as "pending" }, { order: { created_at: status === "pending" ? "ASC" : "DESC" }, take: 100 })
  const [, pending] = await svc.listAndCountReviews({ status: "pending" }, { take: 1 })
  res.json({ reviews: rows, count, pending, reasons: REJECTION_REASONS })
}

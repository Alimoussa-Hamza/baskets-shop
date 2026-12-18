import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { REVIEW_MODULE } from "../../../../modules/review"
import type ReviewModuleService from "../../../../modules/review/service"
import { REJECTION_REASONS, type RejectionReason } from "../../../../lib/reviews"
import { revalidateStorefront } from "../../../../lib/storefront-cache"

// Publier ou refuser un avis. Un refus exige un motif de la charte (jamais la note seule) ; un avis refusé
// peut être republié. La fiche produit est mise à jour tout de suite.
export async function POST(req: MedusaRequest<{ action: "approve" | "reject"; reason?: RejectionReason }>, res: MedusaResponse) {
  const { action, reason } = req.validatedBody
  if (action === "reject" && !(reason && reason in REJECTION_REASONS)) {
    res.status(400).json({ message: "Choisissez le motif du refus parmi ceux de la charte des avis." }); return
  }
  const svc: ReviewModuleService = req.scope.resolve(REVIEW_MODULE)
  const review = await svc.updateReviews({
    id: req.params.id, status: action === "approve" ? "approved" : "rejected",
    rejection_reason: action === "reject" ? reason! : null, moderated_at: new Date(),
  })
  await revalidateStorefront(req.scope, "avis modéré")
  res.json({ review })
}

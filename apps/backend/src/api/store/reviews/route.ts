import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { REVIEW_MODULE } from "../../../modules/review"
import type ReviewModuleService from "../../../modules/review/service"
import { openInvitation } from "../../../lib/review-access"
import { checkReview } from "../../../lib/reviews"

type Body = { token: string; product_id: string; rating: number; title?: string | null; body: string; author_name: string }

// Dépôt d'un avis : lien valide, produit de la commande, un seul avis par produit. Publié après relecture.
export async function POST(req: MedusaRequest<Body>, res: MedusaResponse) {
  const b = req.validatedBody
  const inv = await openInvitation(req.scope, b.token)
  if (!inv) { res.status(404).json({ message: "Ce lien n'est plus valable." }); return }
  const item = inv.items.find((i) => i.product_id === b.product_id)
  if (!item) { res.status(400).json({ message: "Ce produit ne fait pas partie de la commande." }); return }
  if (item.reviewed) { res.status(409).json({ message: "Vous avez déjà donné votre avis sur ce produit. Merci !" }); return }
  const c = checkReview(b)
  if (!c.ok) { res.status(400).json({ message: c.error }); return }
  const svc: ReviewModuleService = req.scope.resolve(REVIEW_MODULE)
  try {
    await svc.createReviews({ ...c.value, product_id: item.product_id, product_title: item.title, order_id: inv.orderId, verified_purchase: true, status: "pending" })
  } catch {
    res.status(409).json({ message: "Vous avez déjà donné votre avis sur ce produit. Merci !" }); return // double envoi simultané
  }
  req.scope.resolve(ContainerRegistrationKeys.LOGGER).info(`[avis] nouvel avis à relire (commande n° ${inv.orderDisplayId})`)
  res.status(201).json({ ok: true })
}

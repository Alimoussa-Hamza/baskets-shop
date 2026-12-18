import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { openInvitation } from "../../../lib/review-access"

// Ouvre le lien personnel reçu par e-mail : produits de la commande à noter. Jeton dans le corps (pas dans l'URL
// du backend, pour ne pas l'écrire dans les journaux).
export async function POST(req: MedusaRequest<{ token: string }>, res: MedusaResponse) {
  const inv = await openInvitation(req.scope, req.validatedBody.token)
  if (!inv) { res.status(404).json({ message: "Ce lien n'est plus valable." }); return }
  res.json({ order_display_id: inv.orderDisplayId, author: inv.author, items: inv.items })
}

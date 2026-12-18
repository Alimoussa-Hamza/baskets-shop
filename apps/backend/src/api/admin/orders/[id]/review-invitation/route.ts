import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { sendReviewInvitation } from "../../../../../lib/review-invite"

// Envoie (ou renvoie) tout de suite l'invitation à donner son avis, sans attendre la tâche quotidienne.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const r = await sendReviewInvitation(req.scope, req.params.id, { force: true })
  if (r === "unavailable") { res.status(409).json({ message: "Invitation impossible : commande annulée, ou e-mails non configurés." }); return }
  res.json({ status: r })
}

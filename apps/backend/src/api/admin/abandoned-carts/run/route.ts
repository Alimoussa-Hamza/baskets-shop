import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { remindCart } from "../../../../lib/abandoned-cart"

// Recette : envoie le rappel d'un panier tout de suite (sans attendre 3 h), avec toutes les autres règles.
// Refusé en production réelle.
export async function POST(req: MedusaRequest<{ cart_id: string }>, res: MedusaResponse) {
  if (process.env.APP_ENV === "production") { res.status(403).json({ message: "Réservé aux environnements de test." }); return }
  res.json({ result: await remindCart(req.scope, req.validatedBody.cart_id, { ignoreAge: true }) })
}

import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { RECOVERY_DAYS } from "../../../lib/abandoned-cart"
import { linkSecret, readLink } from "../../../lib/signed-link"

// Lien « Reprendre ma commande » du rappel : renvoie l'identifiant du panier à rattacher au navigateur.
export async function POST(req: MedusaRequest<{ token: string }>, res: MedusaResponse) {
  const cartId = readLink("cart-recovery", req.validatedBody.token, linkSecret(), RECOVERY_DAYS)
  if (!cartId) { res.status(404).json({ message: "Ce lien n'est plus valable." }); return }
  const { data } = await req.scope.resolve(ContainerRegistrationKeys.QUERY).graph({ entity: "cart", fields: ["id", "completed_at"], filters: { id: cartId } })
  const cart = data[0]
  if (!cart) { res.status(404).json({ message: "Ce panier n'existe plus." }); return }
  if (cart.completed_at) { res.status(410).json({ message: "Cette commande a déjà été passée." }); return }
  res.json({ cart_id: cart.id })
}

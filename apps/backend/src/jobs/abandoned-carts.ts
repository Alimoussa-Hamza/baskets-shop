import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { remindAbandonedCarts } from "../lib/abandoned-cart"

// Toutes les 15 minutes : rappel unique des paniers inactifs depuis 3 h (au plus 48 h), avec e-mail saisi.
export default async function abandonedCartsJob(container: MedusaContainer) {
  const n = await remindAbandonedCarts(container)
  if (n) container.resolve(ContainerRegistrationKeys.LOGGER).info(`[relance] ${n} rappel(s) de panier envoyé(s)`)
}

export const config = { name: "abandoned-carts", schedule: "*/15 * * * *" }

// Relance du panier abandonné (SLZ-7) : UN rappel par panier, 3 h après la dernière activité, si un e-mail a
// été saisi à l'étape 1 de la commande (le client en est informé sous le champ) et que la commande n'a pas
// été passée. Lien de reprise du panier (personnalisations comprises) et lien de désinscription.
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { REMINDER_MODULE } from "../modules/reminder"
import type ReminderModuleService from "../modules/reminder/service"
import { cartReminder, shopOf } from "./emails"
import { describePersonalization } from "./personalization"
import { linkSecret, signLink } from "./signed-link"

import { REMINDER_DELAY_H, REMINDER_WINDOW_H, reminderBlocker, type Blocker, type ReminderCart } from "./reminder-rules"
export { RECOVERY_DAYS, UNSUBSCRIBE_DAYS } from "./reminder-rules"

const CART_FIELDS = ["id", "email", "created_at", "updated_at", "completed_at", "metadata", "items.title", "items.variant_title", "items.quantity", "items.metadata", "sales_channel.metadata"]

export async function remindCart(container: MedusaContainer, cartId: string, opts: { ignoreAge?: boolean } = {}): Promise<Blocker | "envoyé" | "indisponible"> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const { data } = await query.graph({ entity: "cart", fields: CART_FIELDS, filters: { id: cartId } })
  const cart = data[0] as unknown as (ReminderCart & { sales_channel?: { metadata?: Record<string, unknown> | null } | null }) | undefined
  if (!cart) return "indisponible"
  const email = (cart.email ?? "").trim().toLowerCase()
  const optouts: ReminderModuleService = container.resolve(REMINDER_MODULE)
  const optedOut = !!email && (await optouts.listReminderOptouts({ email })).length > 0
  const { data: orders } = email ? await query.graph({ entity: "order", fields: ["id"], filters: { email: cart.email!, created_at: { $gte: cart.created_at } } as never }) : { data: [] }
  const blocker = reminderBlocker(cart, { now: new Date(), optedOut, orderedSince: orders.length > 0, ignoreAge: opts.ignoreAge })
  if (blocker) return blocker

  const shop = shopOf(cart.sales_channel)
  const secret = linkSecret()
  if (!process.env.SMTP_HOST || !shop.siteUrl || secret.length < 16) {
    logger.warn(`[relance] panier ${cart.id} : SMTP, adresse du site ou secret manquant`)
    return "indisponible"
  }
  const mail = cartReminder({
    shop,
    items: (cart.items ?? []).map((i) => ({ text: `${i.quantity > 1 ? `${i.quantity} × ` : ""}${i.title}${i.variant_title && i.variant_title !== "Unique" ? ` (${i.variant_title})` : ""}`, personalization: describePersonalization(i.metadata ?? null) })),
    resumeUrl: `${shop.siteUrl}/panier/reprendre?c=${signLink("cart-recovery", cart.id, secret)}`,
    unsubscribeUrl: `${shop.siteUrl}/desabonnement?t=${signLink("unsubscribe", email, secret)}`,
  })
  // Marqué AVANT l'envoi : en cas d'erreur d'envoi, pas de risque de double rappel au passage suivant
  await container.resolve(Modules.CART).updateCarts(cart.id, { metadata: { ...(cart.metadata ?? {}), reminder_sent_at: new Date().toISOString() } })
  await container.resolve(Modules.NOTIFICATION).createNotifications({ to: cart.email!, channel: "email", template: "cart-reminder", content: mail })
  logger.info(`[relance] rappel envoyé pour le panier ${cart.id}`)
  return "envoyé"
}

/** Tâche planifiée : paniers inactifs depuis 3 à 48 h, avec e-mail, non commandés, jamais relancés. */
export async function remindAbandonedCarts(container: MedusaContainer, now = new Date()): Promise<number> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "cart", fields: ["id", "email", "completed_at", "metadata"],
    filters: { completed_at: null, updated_at: { $lte: new Date(now.getTime() - REMINDER_DELAY_H * 3_600_000), $gte: new Date(now.getTime() - REMINDER_WINDOW_H * 3_600_000) } } as never,
    pagination: { take: 200 },
  })
  let sent = 0
  for (const c of data as { id: string; email?: string | null; metadata?: Record<string, unknown> | null }[]) {
    if (!c.email || c.metadata?.reminder_sent_at) continue
    if ((await remindCart(container, c.id)) === "envoyé") sent++
  }
  return sent
}

// Invitation à donner son avis (SLZ-6) : une seule par commande, 10 jours après l'expédition (tâche quotidienne)
// ou à la demande depuis l'admin. Marquée dans les métadonnées de la commande (review_invited_at).
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { reviewInvitation, shopOf } from "./emails"
import { reviewToken } from "./reviews"

export const reviewSecret = () => process.env.REVIEW_TOKEN_SECRET || process.env.COOKIE_SECRET || ""

export async function sendReviewInvitation(container: MedusaContainer, orderId: string, opts: { force?: boolean } = {}): Promise<"sent" | "already" | "unavailable"> {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({ entity: "order", fields: ["id", "display_id", "email", "metadata", "status", "items.product_id", "items.product_title", "items.title", "sales_channel.metadata"], filters: { id: orderId } })
  const o = data[0] as any
  if (!o?.email || o.status === "canceled") return "unavailable"
  if (o.metadata?.review_invited_at && !opts.force) return "already"
  const shop = shopOf(o.sales_channel)
  const secret = reviewSecret()
  if (!process.env.SMTP_HOST || !shop.siteUrl || secret.length < 16) {
    logger.warn(`[avis] invitation impossible pour #${o.display_id} : SMTP, adresse du site ou secret manquant`)
    return "unavailable"
  }
  const products = [...new Map((o.items ?? []).filter((i: any) => i.product_id).map((i: any) => [i.product_id, i.product_title ?? i.title])).values()] as string[]
  const url = `${shop.siteUrl}/avis?t=${reviewToken(o.id, secret)}`
  await container.resolve(Modules.NOTIFICATION).createNotifications({
    to: o.email, channel: "email", template: "review-invitation", content: reviewInvitation({ orderDisplayId: Number(o.display_id), url, products, shop }),
  })
  await container.resolve(Modules.ORDER).updateOrders(o.id, { metadata: { ...(o.metadata ?? {}), review_invited_at: new Date().toISOString() } })
  logger.info(`[avis] invitation envoyée pour la commande n° ${o.display_id}`)
  return "sent"
}

// Accès d'un client à son invitation : jeton valide → commande et produits notables (un avis par produit).
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { REVIEW_MODULE } from "../modules/review"
import type ReviewModuleService from "../modules/review/service"
import { readReviewToken, suggestedAuthor } from "./reviews"
import { reviewSecret } from "./review-invite"

export type InvitationItem = { product_id: string; title: string; handle: string | null; reviewed: boolean }
export async function openInvitation(container: MedusaContainer, token: string) {
  const t = readReviewToken(token, reviewSecret())
  if (!t) return null
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({ entity: "order", fields: ["id", "display_id", "status", "billing_address.first_name", "billing_address.last_name", "items.product_id", "items.product_title", "items.title", "items.product_handle"], filters: { id: t.orderId } })
  const o = data[0] as any
  if (!o || o.status === "canceled") return null
  const svc: ReviewModuleService = container.resolve(REVIEW_MODULE)
  const done = new Set((await svc.listReviews({ order_id: o.id })).map((r) => r.product_id))
  const items = new Map<string, InvitationItem>()
  for (const i of o.items ?? []) if (i.product_id && !items.has(i.product_id)) items.set(i.product_id, { product_id: i.product_id, title: i.product_title ?? i.title, handle: i.product_handle ?? null, reviewed: done.has(i.product_id) })
  return { orderId: o.id as string, orderDisplayId: Number(o.display_id), author: suggestedAuthor(o.billing_address?.first_name, o.billing_address?.last_name), items: [...items.values()] }
}

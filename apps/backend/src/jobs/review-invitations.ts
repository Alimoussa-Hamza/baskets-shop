import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { SUPPLIER_MODULE } from "../modules/supplier"
import type SupplierModuleService from "../modules/supplier/service"
import { sendReviewInvitation } from "../lib/review-invite"

// Chaque jour à 9 h UTC (10 h à Paris en hiver, 11 h en été) : invitation à donner son avis pour les commandes dont tous les colis sont partis
// depuis au moins 10 jours (délai de livraison + quelques jours d'usage). Une seule invitation par commande.
export const REVIEW_DELAY_DAYS = 10

export default async function reviewInvitationsJob(container: MedusaContainer) {
  const svc: SupplierModuleService = container.resolve(SUPPLIER_MODULE)
  const since = new Date(Date.now() - 60 * 86_400_000), until = new Date(Date.now() - REVIEW_DELAY_DAYS * 86_400_000)
  const spos = await svc.listSupplierOrders({ shipped_at: { $gte: since } }, { take: 1000 })
  const byOrder = new Map<string, typeof spos>()
  for (const s of spos) byOrder.set(s.order_id, [...(byOrder.get(s.order_id) ?? []), s])
  let sent = 0
  for (const [orderId, list] of byOrder) {
    const all = await svc.listSupplierOrders({ order_id: orderId })
    const active = all.filter((s) => s.status !== "cancelled")
    const ready = active.length > 0 && active.every((s) => (s.status === "shipped" || s.status === "delivered") && s.shipped_at && new Date(s.shipped_at) <= until)
    if (ready && list.length && (await sendReviewInvitation(container, orderId)) === "sent") sent++
  }
  container.resolve(ContainerRegistrationKeys.LOGGER).info(`[avis] tâche quotidienne : ${sent} invitation(s) envoyée(s)`)
}

export const config = { name: "review-invitations", schedule: "0 9 * * *" }

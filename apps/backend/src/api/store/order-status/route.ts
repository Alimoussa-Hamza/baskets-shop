import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import type { z } from "zod"
import type { OrderStatusSchema } from "../../middlewares"
import { SUPPLIER_MODULE } from "../../../modules/supplier"
import type SupplierModuleService from "../../../modules/supplier/service"
import { computeTracking, type TrackingFulfillment, type TrackingSupplierOrder } from "../../../lib/order-tracking"
import { describePersonalization } from "../../../lib/personalization"

// Suivi de commande sans compte : n° de commande + e-mail. Jamais d'adresse dans la réponse (le n° et l'e-mail
// peuvent circuler, l'adresse reste privée). Réponse 404 identique si la commande n'existe pas ou si l'e-mail
// diffère : pas de découverte de commandes. Limite de 10 requêtes par minute et par IP (middlewares).
export async function POST(req: MedusaRequest<z.infer<typeof OrderStatusSchema>>, res: MedusaResponse) {
  const { order_display_id, email } = req.validatedBody
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "order",
    fields: [
      "id", "display_id", "email", "created_at", "status", "canceled_at", "total", "currency_code",
      "items.id", "items.title", "items.variant_title", "items.quantity", "items.metadata", "items.product.metadata",
      "fulfillments.created_at", "fulfillments.shipped_at", "fulfillments.delivered_at", "fulfillments.canceled_at",
      "fulfillments.labels.tracking_number", "fulfillments.labels.tracking_url",
    ],
    filters: { display_id: order_display_id as unknown as string },
  })
  const order = data[0] as any
  if (!order || order.email?.toLowerCase() !== email.toLowerCase()) {
    res.status(404).json({ message: "Aucune commande correspondante." })
    return
  }
  const svc: SupplierModuleService = req.scope.resolve(SUPPLIER_MODULE)
  const spos = await svc.listSupplierOrders({ order_id: order.id })
  const tracking = computeTracking({
    created_at: order.created_at, status: order.status, canceled_at: order.canceled_at,
    supplierOrders: spos as unknown as TrackingSupplierOrder[],
    fulfillments: (order.fulfillments ?? []) as TrackingFulfillment[],
  })
  res.json({
    order_display_id: Number(order.display_id),
    created_at: order.created_at,
    total: Number(order.total), currency_code: order.currency_code,
    items: (order.items ?? []).map((i: any) => ({
      title: i.title, variant: i.variant_title ?? null, quantity: Number(i.quantity),
      personalization: describePersonalization(i.metadata),
      delivery_days: typeof i.product?.metadata?.delivery_days === "string" ? i.product.metadata.delivery_days : null,
    })),
    ...tracking,
  })
}

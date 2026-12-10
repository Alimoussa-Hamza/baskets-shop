import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { SUPPLIER_MODULE } from "../../../../modules/supplier"
import type SupplierModuleService from "../../../../modules/supplier/service"
import { atelierCsv, atelierHtml, type AtelierSheet } from "../../../../lib/atelier"
import { shopOf } from "../../../../lib/emails"
import { FONTS, MOTIFS } from "../../../../lib/personalization"
import type { SupplierLine } from "../../../../lib/supplier-lines"

// Documents de l'atelier, ouverts depuis l'admin (session de l'administrateur) :
//   ?format=csv|html (html par défaut : fiches imprimables)
//   &id=spo_1,spo_2 (des commandes fournisseur précises), &order=order_… (celles d'une commande client)
//   ou &status=to_place|placed (un lot ; « à préparer » par défaut)
const STATUSES = ["to_place", "placed", "shipped", "delivered", "cancelled"] as const
const STATUS_LABEL: Record<string, string> = { to_place: "À préparer", placed: "En fabrication", shipped: "Expédié", delivered: "Livré", cancelled: "Annulé" }

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const q = req.query as Record<string, unknown>
  const ids = typeof q.id === "string" ? q.id.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 200) : []
  const orderId = typeof q.order === "string" && /^order_[A-Za-z0-9]+$/.test(q.order) ? q.order : null
  const status = STATUSES.find((s) => s === q.status) ?? "to_place"
  const svc: SupplierModuleService = req.scope.resolve(SUPPLIER_MODULE)
  const filters = ids.length ? { id: ids } : orderId ? { order_id: orderId } : { status }
  const rows = await svc.listSupplierOrders(filters, { relations: ["supplier"], order: { created_at: "ASC" }, take: 200 })

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const orderIds = [...new Set(rows.map((r) => r.order_id))]
  const { data: orders } = orderIds.length
    ? await query.graph({ entity: "order", fields: ["id", "display_id", "shipping_address.*", "sales_channel.metadata"], filters: { id: orderIds } })
    : { data: [] }
  const byId = new Map(orders.map((o) => [o.id, o]))

  const sheets: AtelierSheet[] = rows.map((r) => {
    const o = byId.get(r.order_id)
    const a = o?.shipping_address
    return {
      reference: r.id, orderDisplayId: o ? Number(o.display_id) : null, createdAt: new Date(r.created_at), status: STATUS_LABEL[r.status] ?? r.status,
      supplier: r.supplier.name,
      shipTo: a ? [`${a.first_name ?? ""} ${a.last_name ?? ""}`.trim(), a.address_1, a.address_2, `${a.postal_code ?? ""} ${a.city ?? ""}`.trim(), a.phone ? `Tél. ${a.phone}` : null].filter((x): x is string => !!x) : [],
      lines: (((r.lines as { lines?: SupplierLine[] } | null)?.lines) ?? []).map((l) => ({
        quantity: l.quantity, title: l.title, color: l.variant, sku: l.sku,
        child_first_name: l.personalization?.child_first_name ?? null,
        motif: l.personalization?.motif ? MOTIFS[l.personalization.motif] ?? l.personalization.motif : null,
        font_style: l.personalization?.font_style ? FONTS[l.personalization.font_style] ?? l.personalization.font_style : null,
        gift_note: l.personalization?.gift_note ?? null,
      })),
    }
  })

  const stamp = new Date().toISOString().slice(0, 10)
  res.setHeader("Cache-Control", "no-store")
  if (q.format === "csv") {
    res.setHeader("Content-Type", "text/csv; charset=utf-8")
    res.setHeader("Content-Disposition", `attachment; filename="atelier-${ids.length || orderId ? "selection" : status}-${stamp}.csv"`)
    res.send(atelierCsv(sheets))
    return
  }
  const shop = shopOf((orders[0] as { sales_channel?: { metadata?: Record<string, unknown> | null } } | undefined)?.sales_channel).name
  res.setHeader("Content-Type", "text/html; charset=utf-8")
  // Page autonome : aucun script externe, seul le bouton « Imprimer » (script en ligne)
  res.setHeader("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'")
  res.send(atelierHtml(sheets, shop))
}

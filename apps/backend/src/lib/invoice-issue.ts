// Émission des factures : une par commande, numéro suivant de l'année, figé à l'émission (SLZ-5).
// Appelée à la confirmation de commande (avant l'e-mail, pour joindre le PDF) et, à défaut, à la demande
// (admin, renvoi au client). Deux émissions simultanées ne peuvent pas prendre le même numéro : index unique
// (année, numéro) et nouvel essai avec le numéro suivant.
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { INVOICE_MODULE } from "../modules/invoice"
import type InvoiceModuleService from "../modules/invoice/service"
import { buildInvoice, invoiceNumber, parisYear, renderInvoicePdf, sellerFromEnv, type InvoiceData, type InvoiceOrder } from "./invoice"

export const INVOICE_ORDER_FIELDS = [
  "id", "display_id", "email", "created_at", "currency_code", "total", "discount_total",
  "items.title", "items.variant_title", "items.variant_sku", "items.quantity", "items.unit_price", "items.total", "items.discount_total", "items.metadata", "items.tax_lines.rate",
  "shipping_methods.name", "shipping_methods.amount", "shipping_methods.total", "shipping_methods.tax_lines.rate",
  "billing_address.*", "shipping_address.*",
]

export async function ensureInvoice(container: MedusaContainer, orderId: string): Promise<InvoiceData> {
  const svc: InvoiceModuleService = container.resolve(INVOICE_MODULE)
  const [existing] = await svc.listInvoices({ order_id: orderId })
  if (existing) return existing.data as unknown as InvoiceData

  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({ entity: "order", fields: INVOICE_ORDER_FIELDS, filters: { id: orderId } })
  const order = data[0] as unknown as InvoiceOrder | undefined
  if (!order) throw new Error(`commande ${orderId} introuvable`)

  for (let attempt = 0; attempt < 5; attempt++) {
    const issuedAt = new Date(), year = parisYear(issuedAt)
    const [last] = await svc.listInvoices({ year }, { order: { seq: "DESC" }, take: 1 })
    const seq = (last?.seq ?? 0) + 1
    const inv = buildInvoice(order, sellerFromEnv(), invoiceNumber(year, seq), issuedAt)
    try {
      await svc.createInvoices({ order_id: orderId, number: inv.number, year, seq, issued_at: issuedAt, data: inv as unknown as Record<string, unknown> })
      container.resolve(ContainerRegistrationKeys.LOGGER).info(`[facture] ${inv.number} émise pour la commande n° ${order.display_id}`)
      return inv
    } catch (e) {
      // Facture créée entre-temps pour cette commande (autre émission en parallèle) : on la reprend
      const [again] = await svc.listInvoices({ order_id: orderId })
      if (again) return again.data as unknown as InvoiceData
      if (attempt === 4) throw e // numéro pris 5 fois de suite : on remonte l'erreur
    }
  }
  throw new Error("émission de facture impossible")
}

export const invoiceFilename = (inv: InvoiceData) => `Facture-${inv.number}.pdf`

export async function invoicePdf(container: MedusaContainer, orderId: string): Promise<{ inv: InvoiceData; pdf: Buffer }> {
  const inv = await ensureInvoice(container, orderId)
  return { inv, pdf: await renderInvoicePdf(inv) }
}

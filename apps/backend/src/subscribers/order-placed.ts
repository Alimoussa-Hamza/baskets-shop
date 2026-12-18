import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { orderConfirmation, shopOf } from "../lib/emails"
import { describePersonalization } from "../lib/personalization"
import { invoiceFilename, invoicePdf } from "../lib/invoice-issue"

// Confirmation de commande au client (copie cachée à la boutique).
export default async function handler({ event, container }: SubscriberArgs<{ id: string }>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  // Facture émise à la commande (numéro chronologique), même si l'e-mail ne peut pas partir
  let invoice: Awaited<ReturnType<typeof invoicePdf>> | null = null
  try { invoice = await invoicePdf(container, event.data.id) }
  catch (e) { logger.error(`[facture] commande ${event.data.id} : ${(e as Error).message}`) }
  if (!process.env.SMTP_HOST) {
    logger.warn(`[commande] ${event.data.id} : aucun e-mail de confirmation, SMTP non configuré`)
    return
  }
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "order",
    fields: ["id", "display_id", "email", "total", "tax_total", "shipping_total", "items.title", "items.variant_title", "items.quantity", "items.total", "items.metadata", "shipping_methods.name", "shipping_address.*", "sales_channel.metadata"],
    filters: { id: event.data.id },
  })
  const o = data[0]
  if (!o?.email) return
  const a = o.shipping_address
  const mail = orderConfirmation({
    displayId: Number(o.display_id),
    items: (o.items ?? []).map((i: any) => ({ title: i.title, variant: i.variant_title, quantity: Number(i.quantity), total: Number(i.total), personalization: describePersonalization(i.metadata) })),
    shop: shopOf(o.sales_channel as { metadata?: Record<string, unknown> | null } | null),
    shippingName: o.shipping_methods?.[0]?.name, shippingTotal: Number(o.shipping_total), taxTotal: Number(o.tax_total), total: Number(o.total),
    invoiceNumber: invoice?.inv.number ?? null,
    address: a ? [`${a.first_name ?? ""} ${a.last_name ?? ""}`.trim(), a.address_1, `${a.postal_code ?? ""} ${a.city ?? ""}`.trim()].filter(Boolean).join(", ") : undefined,
  })
  await container.resolve(Modules.NOTIFICATION).createNotifications({
    to: o.email, channel: "email", template: "order-confirmation", content: mail, data: { order_id: o.id },
    attachments: invoice ? [{ filename: invoiceFilename(invoice.inv), content: invoice.pdf.toString("base64"), content_type: "application/pdf", disposition: "attachment" }] : null,
    provider_data: process.env.SHOP_NOTIFY_EMAIL ? { bcc: process.env.SHOP_NOTIFY_EMAIL } : undefined,
  })
  logger.info(`[commande] confirmation envoyée pour #${o.display_id}`)
}

export const config: SubscriberConfig = { event: "order.placed" }

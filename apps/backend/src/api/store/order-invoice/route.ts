import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import type { z } from "zod"
import type { OrderStatusSchema } from "../../middlewares"
import { invoiceMail, shopOf } from "../../../lib/emails"
import { invoiceFilename, invoicePdf } from "../../../lib/invoice-issue"

// Renvoi de la facture, demandé depuis la page de suivi : le PDF (nom et adresse du client) part UNIQUEMENT
// à l'e-mail de la commande, jamais dans la réponse. Réponse identique que la commande corresponde ou non.
// Limite : 5 demandes par minute et par IP.
export async function POST(req: MedusaRequest<z.infer<typeof OrderStatusSchema>>, res: MedusaResponse) {
  const { order_display_id, email } = req.validatedBody
  const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER)
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({ entity: "order", fields: ["id", "display_id", "email", "sales_channel.metadata"], filters: { display_id: order_display_id as unknown as string } })
  const order = data[0]
  if (order && order.email?.toLowerCase() === email.toLowerCase()) {
    if (!process.env.SMTP_HOST) {
      logger.error("[facture] renvoi impossible : SMTP non configuré")
      res.status(503).json({ message: "L'envoi d'e-mails est momentanément indisponible." })
      return
    }
    const { inv, pdf } = await invoicePdf(req.scope, order.id)
    await req.scope.resolve(Modules.NOTIFICATION).createNotifications({
      to: order.email!, channel: "email", template: "invoice",
      content: invoiceMail({ number: inv.number, orderDisplayId: inv.orderDisplayId, shop: shopOf(order.sales_channel as { metadata?: Record<string, unknown> | null } | null) }),
      attachments: [{ filename: invoiceFilename(inv), content: pdf.toString("base64"), content_type: "application/pdf", disposition: "attachment" }],
    })
    logger.info(`[facture] ${inv.number} renvoyée au client`)
  }
  res.status(202).json({ ok: true })
}

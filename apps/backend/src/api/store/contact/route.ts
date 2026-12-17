import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import type { z } from "zod"
import type { ContactSchema } from "../../middlewares"
import { contactAck, contactToShop } from "../../../lib/emails"

// Délai de réponse annoncé au client (page Contact et accusé) : à tenir réellement. Source unique :
// la page Contact le lit via GET /store/contact.
const REPLY_DELAY = () => process.env.CONTACT_REPLY_DELAY?.trim() || "sous 2 jours ouvrés"

export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  res.json({ reply_delay: REPLY_DELAY() })
}

// Formulaire de contact : e-mail à la boutique (CONTACT_INBOX, à défaut SHOP_NOTIFY_EMAIL) avec réponse
// directe au client, puis accusé au client. Champ piège « website » : un robot qui le remplit reçoit
// la même réponse qu'un humain, mais rien n'est envoyé. Limite : 5 messages par minute et par IP.
export async function POST(req: MedusaRequest<z.infer<typeof ContactSchema>>, res: MedusaResponse) {
  const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER)
  const { website, name, email, subject, order_display_id, message } = req.validatedBody
  if (website) {
    logger.info("[contact] message ignoré (champ piège rempli)")
    res.status(201).json({ ok: true })
    return
  }
  const inbox = process.env.CONTACT_INBOX?.trim() || process.env.SHOP_NOTIFY_EMAIL?.trim()
  if (!process.env.SMTP_HOST || !inbox) {
    logger.error("[contact] message non transmis : SMTP_HOST ou CONTACT_INBOX manquant")
    res.status(503).json({ message: "Le formulaire est momentanément indisponible." })
    return
  }
  const data = { name, email, subject, orderDisplayId: order_display_id ?? null, message, receivedAt: new Date() }
  const notif = req.scope.resolve(Modules.NOTIFICATION)
  await notif.createNotifications({
    to: inbox, channel: "email", template: "contact-shop", content: contactToShop(data), provider_data: { reply_to: email },
  })
  await notif.createNotifications({
    to: email, channel: "email", template: "contact-ack", content: contactAck({ ...data, replyDelay: REPLY_DELAY() }),
  })
  logger.info(`[contact] message transmis (${subject}${order_display_id ? `, commande ${order_display_id}` : ""})`)
  res.status(201).json({ ok: true })
}

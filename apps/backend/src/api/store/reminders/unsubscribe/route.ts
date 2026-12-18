import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { REMINDER_MODULE } from "../../../../modules/reminder"
import type ReminderModuleService from "../../../../modules/reminder/service"
import { UNSUBSCRIBE_DAYS } from "../../../../lib/abandoned-cart"
import { linkSecret, readLink } from "../../../../lib/signed-link"

// Lien « Ne plus recevoir de rappel » : l'adresse rejoint la liste d'exclusion (idempotent). Confirmé par un
// bouton sur la page (un logiciel de messagerie qui ouvre les liens ne désinscrit personne par erreur).
export async function POST(req: MedusaRequest<{ token: string }>, res: MedusaResponse) {
  const email = readLink("unsubscribe", req.validatedBody.token, linkSecret(), UNSUBSCRIBE_DAYS)?.trim().toLowerCase()
  if (!email) { res.status(404).json({ message: "Ce lien n'est plus valable." }); return }
  const svc: ReminderModuleService = req.scope.resolve(REMINDER_MODULE)
  if (!(await svc.listReminderOptouts({ email })).length) await svc.createReminderOptouts({ email }).catch(() => {}) // déjà inscrite en parallèle
  req.scope.resolve(ContainerRegistrationKeys.LOGGER).info("[relance] désinscription enregistrée")
  res.json({ ok: true })
}

import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { WITHDRAWAL_MODULE } from "../../../../modules/withdrawal"
import type WithdrawalModuleService from "../../../../modules/withdrawal/service"
import type { z } from "zod"
import type { ConfirmWithdrawalSchema } from "../../../middlewares"
import { isPersonalized } from "../../../../lib/personalization"

// ÉTAPE 2/2 : confirmation explicite -> accusé de réception horodaté (acknowledged_at).
export async function POST(req: MedusaRequest<z.infer<typeof ConfirmWithdrawalSchema>>, res: MedusaResponse) {
  const { id, email, scope, item_ids } = req.validatedBody
  const svc: WithdrawalModuleService = req.scope.resolve(WITHDRAWAL_MODULE)
  const [wd] = await svc.listWithdrawalRequests({ id })
  if (!wd || wd.email.toLowerCase() !== email.toLowerCase()) {
    res.status(404).json({ message: "Demande introuvable." })
    return
  }
  if (wd.status !== "draft") {
    // idempotent : rejouer la confirmation renvoie le même accusé
    res.json({ id: wd.id, status: wd.status, acknowledged_at: wd.acknowledged_at })
    return
  }
  // Les articles doivent appartenir à la commande (aucun identifiant arbitraire accepté) et ne pas être
  // personnalisés : ceux-là sont exclus de la rétractation (L221-28, 3°).
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({ entity: "order", fields: ["items.id", "items.metadata"], filters: { id: wd.order_id } })
  const all = data[0]?.items ?? []
  const eligible = new Set(all.filter((i) => !isPersonalized(i!.metadata)).map((i) => i!.id))
  // Choix de l'étape 2 s'il est fourni, sinon celui de l'étape 1
  const stored = (wd.item_ids as { ids?: string[] } | null)?.ids
  const asked: unknown[] = (scope ?? wd.scope) === "full" ? [...eligible] : (scope === "partial" ? item_ids : stored) ?? []
  const wanted = asked.filter((x): x is string => typeof x === "string")
  const ids = [...new Set(wanted)].filter((x) => eligible.has(x))
  if (ids.length === 0 || ids.length !== new Set(wanted).size) {
    res.status(400).json({ message: eligible.size
      ? "Choisissez au moins un article non personnalisé de la commande."
      : "Les articles personnalisés ne peuvent pas faire l'objet d'une rétractation (article L221-28, 3° du Code de la consommation)." })
    return
  }
  // Tous les articles de la commande = rétractation totale ; sinon partielle (dont le cas « tout sauf le personnalisé »)
  const choice: { scope: "full" | "partial"; item_ids: { ids: string[] } | null } =
    ids.length === all.length ? { scope: "full", item_ids: null } : { scope: "partial", item_ids: { ids } }
  const updated = await svc.updateWithdrawalRequests({ id, ...choice, status: "acknowledged", acknowledged_at: new Date() })
  // L accusé doit aussi être envoyé sur un support durable (e-mail) : événement consommé par le worker.
  await req.scope.resolve("event_bus").emit({ name: "withdrawal.acknowledged", data: { id: updated.id } })
  res.json({ id: updated.id, status: updated.status, acknowledged_at: updated.acknowledged_at })
}

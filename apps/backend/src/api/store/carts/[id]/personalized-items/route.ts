import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { addToCartWorkflowId } from "@medusajs/core-flows"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import type { z } from "zod"
import type { PersonalizedItemSchema } from "../../../../middlewares"
import { readConfig, validatePersonalization } from "../../../../../lib/personalization"

// Ajout au panier d'un article personnalisé. La saisie est validée ICI (le site ne fait qu'afficher les mêmes
// messages) et enregistrée dans les métadonnées de la ligne. Le prix reste celui de la variante, calculé par Medusa.
// Deux prénoms différents = deux métadonnées différentes = deux lignes (Medusa ne fusionne qu'à métadonnées égales).
export async function POST(req: MedusaRequest<z.infer<typeof PersonalizedItemSchema>>, res: MedusaResponse) {
  const { variant_id, quantity, personalization } = req.validatedBody
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({ entity: "product_variant", fields: ["id", "product.metadata"], filters: { id: variant_id } })
  const config = readConfig(data[0]?.product?.metadata as Record<string, unknown> | undefined)
  if (!config) {
    res.status(400).json({ message: "Cet article n'est pas personnalisable." })
    return
  }
  const r = validatePersonalization(personalization, config)
  if (!r.ok) {
    res.status(400).json({ message: Object.values(r.errors)[0], errors: r.errors })
    return
  }
  await req.scope.resolve(Modules.WORKFLOW_ENGINE).run(addToCartWorkflowId, {
    input: { cart_id: req.params.id, items: [{ variant_id, quantity, metadata: r.value }] },
  })
  res.status(200).json({ personalization: r.value })
}

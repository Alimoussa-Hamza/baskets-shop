import { defineMiddlewares, validateAndTransformBody } from "@medusajs/framework/http"
import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { z } from "zod"
import { readConfig } from "../lib/personalization"
import { createLimiter, type Limiter } from "../lib/rate-limit"

const ipOf = (req: MedusaRequest) => (req.headers["x-forwarded-for"] as string | undefined)?.split(",")[0]?.trim() || req.ip || "unknown"

const limitWith = (limiter: Limiter) => (req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) => {
  const r = limiter(ipOf(req))
  if (!r.allowed) {
    res.setHeader("Retry-After", String(r.retryAfterSec))
    res.status(429).json({ message: "Trop de requêtes, réessayez dans un instant." })
    return
  }
  next()
}

const rateLimit = limitWith(createLimiter(10, 60_000)) // 10 requêtes / minute / IP sur les formulaires publics
const trackRateLimit = limitWith(createLimiter(10, 60_000)) // suivi de commande : compteur séparé de la rétractation
const invoiceRateLimit = limitWith(createLimiter(5, 60_000)) // renvoi de facture par e-mail
const reviewRateLimit = limitWith(createLimiter(10, 60_000)) // avis : lien d'invitation et dépôt
const recoveryRateLimit = limitWith(createLimiter(10, 60_000)) // liens du rappel de panier
const contactRateLimit = limitWith(createLimiter(5, 60_000)) // formulaire de contact
const cartRateLimit = limitWith(createLimiter(30, 60_000)) // ajouts personnalisés : un client tape plusieurs prénoms

// Les métadonnées d'une ligne portent la personnalisation validée (et l'exclusion de la rétractation, L221-28) :
// seule la route /personalized-items peut les écrire. Les routes standard de Medusa les refusent, et refusent
// les produits personnalisables, pour qu'aucune saisie non validée n'arrive jusqu'à l'atelier.
async function hasPersonalizable(req: MedusaRequest, variantIds: string[]) {
  if (!variantIds.length) return false
  const { data } = await req.scope.resolve(ContainerRegistrationKeys.QUERY).graph({
    entity: "product_variant", fields: ["id", "product.metadata"], filters: { id: variantIds },
  })
  return data.some((v) => readConfig(v.product?.metadata as Record<string, unknown> | undefined) !== null)
}

const guardStandardLineItems = async (req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) => {
  const body = (req.body ?? {}) as { metadata?: unknown; variant_id?: unknown; items?: { metadata?: unknown; variant_id?: unknown }[] }
  const items = Array.isArray(body.items) ? body.items : [body]
  if (items.some((i) => i?.metadata !== undefined && i?.metadata !== null)) {
    res.status(400).json({ message: "Métadonnées d'article non autorisées." })
    return
  }
  const ids = items.map((i) => i?.variant_id).filter((v): v is string => typeof v === "string")
  if (await hasPersonalizable(req, ids)) {
    res.status(400).json({ message: "Cet article se personnalise : utilisez l'ajout personnalisé." })
    return
  }
  next()
}

export const PersonalizedItemSchema = z.object({
  variant_id: z.string().max(64),
  quantity: z.number().int().min(1).max(10).default(1),
  // Contenu vérifié par lib/personalization selon la configuration du produit
  personalization: z.object({
    child_first_name: z.string().max(100).optional(),
    motif: z.string().max(40).optional(),
    font_style: z.string().max(40).optional(),
    gift_note: z.string().max(500).optional(),
  }).strict(),
}).strict()

// Texte libre : caractères de contrôle retirés (sauf retours à la ligne), espaces de début et fin supprimés
const clean = (max: number, min = 1) => z.string().transform((v) => v.replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, "").trim()).pipe(z.string().min(min).max(max))
export const ContactSchema = z.object({
  name: clean(80, 2),
  email: z.string().trim().email().max(254),
  subject: z.enum(["avant_achat", "commande", "souci", "autre"]),
  order_display_id: z.number().int().positive().nullish(),
  message: clean(2000, 10),
  website: z.string().max(200).optional(), // champ piège invisible
})

export const ReviewInvitationSchema = z.object({ token: z.string().min(20).max(300) })
export const CreateReviewSchema = z.object({
  token: z.string().min(20).max(300),
  product_id: z.string().max(64),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(200).nullish(),
  body: z.string().max(4000),
  author_name: z.string().max(200),
})
export const ModerateReviewSchema = z.object({ action: z.enum(["approve", "reject"]), reason: z.string().max(40).optional() })

export const LinkTokenSchema = z.object({ token: z.string().min(20).max(600) })
export const RunReminderSchema = z.object({ cart_id: z.string().max(64) })

export const OrderStatusSchema = z.object({
  order_display_id: z.number().int().positive(),
  email: z.string().email().max(254),
})

export const StartWithdrawalSchema = z.object({
  order_display_id: z.number().int().positive(),
  email: z.string().email().max(254),
  scope: z.enum(["full", "partial"]).default("full"),
  item_ids: z.array(z.string().max(64)).max(50).optional(),
})

export const ConfirmWithdrawalSchema = z.object({
  id: z.string().max(64),
  email: z.string().email().max(254),
  // Choix fait à l'étape 2 : toute la commande ou certains articles (rétractation partielle)
  scope: z.enum(["full", "partial"]).optional(),
  item_ids: z.array(z.string().max(64)).max(50).optional(),
})

export const ShipSupplierOrderSchema = z.object({
  tracking_number: z.string().trim().min(3).max(100),
  carrier: z.string().trim().max(100).optional(),
})

const SupplierFields = {
  name: z.string().trim().min(2).max(120),
  country: z.string().trim().length(2).transform((c) => c.toLowerCase()), // pays de l'entrepôt d'expédition (ISO 2 lettres)
  email: z.string().trim().email().max(254),
  vat_number: z.string().trim().max(40).nullish(),
  lead_time_days: z.number().int().min(0).max(90),
  ships_from_eu: z.boolean(),
  written_agreement_ref: z.string().trim().max(200).nullish(),
  integration: z.enum(["email", "cj"]),
  logistic_name: z.string().trim().max(100).nullish(),
  active: z.boolean(),
}
// CJ exige un transporteur ; sans lui la transmission échouerait à chaque commande.
const needsCarrier = (v: { integration?: string; logistic_name?: string | null }) => v.integration !== "cj" || !!v.logistic_name
export const CreateSupplierSchema = z.object(SupplierFields).refine(needsCarrier, { message: "Transporteur CJ obligatoire", path: ["logistic_name"] })
export const UpdateSupplierSchema = z.object(SupplierFields).partial()

export const ProductSupplierSchema = z.object({
  supplier_id: z.string().max(64).nullable(), // null = produit sans fournisseur
  variants: z.array(z.object({
    id: z.string().max(64),
    supplier_sku: z.string().trim().max(64).nullish(),
    supplier_cost_cents: z.number().int().min(0).max(10_000_000).nullish(),
  })).max(500),
})

export const CjImportSchema = z.object({
  supplier_id: z.string().max(64),
  category_id: z.string().max(64),
  gender: z.enum(["female", "male"]), // genre du rayon, pour l'outil d'import CJ
})

// Bandeau d'offre (Black Friday, Noël…) : lien interne uniquement, date de fin facultative
export const CampaignSchema = z.object({
  active: z.boolean(),
  text: z.string().trim().max(120),
  link: z.string().trim().max(200).regex(/^\/[^/]/, "Lien interne commençant par /").nullish(),
  ends_at: z.string().datetime().nullish(),
}).refine((c) => !c.active || c.text.length > 0, { message: "Texte obligatoire pour activer le bandeau", path: ["text"] })

export default defineMiddlewares({
  routes: [
    { matcher: "/admin/campaign", method: "POST", middlewares: [validateAndTransformBody(CampaignSchema)] },
    { matcher: "/admin/suppliers", method: "POST", middlewares: [validateAndTransformBody(CreateSupplierSchema)] },
    { matcher: "/admin/suppliers/:id", method: "POST", middlewares: [validateAndTransformBody(UpdateSupplierSchema)] },
    { matcher: "/admin/products/:id/supplier", method: "POST", middlewares: [validateAndTransformBody(ProductSupplierSchema)] },
    { matcher: "/admin/cj/products/:pid/import", method: "POST", middlewares: [validateAndTransformBody(CjImportSchema)] },
    { matcher: "/admin/supplier-orders/:id/ship", method: "POST", middlewares: [validateAndTransformBody(ShipSupplierOrderSchema)] },
    { matcher: "/store/review-invitation", method: "POST", middlewares: [reviewRateLimit, validateAndTransformBody(ReviewInvitationSchema)] },
    { matcher: "/store/reviews", method: "POST", middlewares: [reviewRateLimit, validateAndTransformBody(CreateReviewSchema)] },
    { matcher: "/admin/reviews/:id", method: "POST", middlewares: [validateAndTransformBody(ModerateReviewSchema)] },
    { matcher: "/store/cart-recovery", method: "POST", middlewares: [recoveryRateLimit, validateAndTransformBody(LinkTokenSchema)] },
    { matcher: "/store/reminders/unsubscribe", method: "POST", middlewares: [recoveryRateLimit, validateAndTransformBody(LinkTokenSchema)] },
    { matcher: "/admin/abandoned-carts/run", method: "POST", middlewares: [validateAndTransformBody(RunReminderSchema)] },
    { matcher: "/store/order-invoice", method: "POST", middlewares: [invoiceRateLimit, validateAndTransformBody(OrderStatusSchema)] },
    { matcher: "/store/contact", method: "POST", middlewares: [contactRateLimit, validateAndTransformBody(ContactSchema)] },
    { matcher: "/store/order-status", method: "POST", middlewares: [trackRateLimit, validateAndTransformBody(OrderStatusSchema)] },
    { matcher: "/store/withdrawals/start", method: "POST", middlewares: [rateLimit, validateAndTransformBody(StartWithdrawalSchema)] },
    { matcher: "/store/withdrawals/confirm", method: "POST", middlewares: [rateLimit, validateAndTransformBody(ConfirmWithdrawalSchema)] },
    { matcher: "/store/carts/:id/personalized-items", method: "POST", middlewares: [cartRateLimit, validateAndTransformBody(PersonalizedItemSchema)] },
    { matcher: "/store/carts", method: "POST", middlewares: [guardStandardLineItems] },
    { matcher: "/store/carts/:id/line-items", method: "POST", middlewares: [guardStandardLineItems] },
    { matcher: "/store/carts/:id/line-items/:line_id", method: "POST", middlewares: [guardStandardLineItems] },
  ],
})

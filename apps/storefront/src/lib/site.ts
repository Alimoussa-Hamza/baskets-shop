import { BRAND } from "./brand"

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:8000"
export const BACKEND_URL = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ?? "http://localhost:9000"
export const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY ?? ""
export const SITE_NAME = BRAND.name
export const FREE_SHIPPING_THRESHOLD = BRAND.freeShippingFrom // € TTC, identique au tarif de livraison du canal dans Medusa
// Paiement factice (fournisseur « system default » de Medusa) : JAMAIS en production.
export const TEST_PAYMENT = process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_TEST_PAYMENT === "1"
// Paiement par carte : actif dès que la clé publiable Stripe est fournie (clés TEST hors production).
export const STRIPE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ""
export const STRIPE_PROVIDER = "pp_stripe_stripe"
// Une seule promesse partout (titres, partage, pied de page)
export const TAGLINE = BRAND.tagline

import type { Product, Variant } from "./medusa"
import { BRAND, type Rayon } from "./brand"
import { FABRIC } from "./personalization"

// Rayons de la boutique (lib/brand.ts) : chacun contient tous les produits du canal de vente.
export const GENRES: Record<string, Rayon> = BRAND.rayons
export const RAYON = Object.keys(GENRES)[0]

/** Quantité vendable : un article fabriqué à la commande (stock non géré) est toujours disponible. */
export const availableQty = (v: Variant) => (v.manage_inventory === false ? 99 : v.inventory_quantity ?? 0)

/** Pastille d'un coloris textile ; coloris inconnu : sable neutre. */
export const swatch = (name: string): string => FABRIC[name]?.fabric ?? "#e2cba6"

// Délai de livraison annoncé (obligation d'information, art. L221-5) : métadonnée produit delivery_days
// (fabrication + livraison, ex. « 4 à 6 »), sinon ce délai par défaut.
export const DEFAULT_DELIVERY = "4 à 6"
export const deliveryDays = (meta?: Record<string, unknown> | null) =>
  typeof meta?.delivery_days === "string" && meta.delivery_days.trim() ? meta.delivery_days.trim() : DEFAULT_DELIVERY
const maxDays = (s: string) => Math.max(0, ...(s.match(/\d+/g) ?? []).map(Number))
/** Délai d'un panier : celui de l'article le plus long à livrer. */
export const longestDelivery = (metas: (Record<string, unknown> | null | undefined)[]) =>
  metas.map(deliveryDays).reduce((a, b) => (maxDays(b) > maxDays(a) ? b : a), DEFAULT_DELIVERY)

export const eur = (n: number) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(n)

export function productPath(p: Product): string {
  const cat = p.categories?.[0]?.handle ?? "articles"
  return `/${RAYON}/${cat}/${p.handle}`
}

export function optionValue(v: Variant, title: string): string | undefined {
  return v.options?.find((o) => o.option?.title === title)?.value
}

/** Prix barré d'une variante : seulement si une liste de prix soldés s'applique ET que le prix est sous le plus bas
 * des 30 derniers jours (art. L112-1-1 Code conso, relevé par le backend). Sinon null : aucun prix barré. */
export function compareAt(v: Variant): number | null {
  const cp = v.calculated_price
  const ref = Number(v.metadata?.price_ref_30d)
  if (!cp?.is_calculated_price_price_list || !Number.isFinite(ref) || ref <= 0) return null
  return cp.calculated_amount < ref ? ref : null
}
export const discountPct = (price: number, ref: number | null) => (ref ? Math.round((1 - price / ref) * 100) : 0)

export function minPrice(p: Product): number {
  const prices = (p.variants ?? []).map((v) => v.calculated_price?.calculated_amount).filter((x): x is number => typeof x === "number")
  return prices.length ? Math.min(...prices) : 0
}

/** Carte produit allégée, passée aux composants client (évite d'envoyer tout l'objet Medusa). */
export type Card = {
  id: string; handle: string; title: string; subtitle: string; href: string
  price: number; compareAt: number | null; colors: string[]; category: string; image: string | null
  inStock: boolean; lowStock: boolean
}

export function toCard(p: Product): Card {
  const vs = p.variants ?? []
  const colors = [...new Set(vs.map((v) => optionValue(v, "Couleur")).filter((x): x is string => !!x))]
  const inStock = vs.filter((v) => availableQty(v) > 0)
  const price = minPrice(p)
  // Prix barré de la variante la moins chère (celle dont le prix est affiché)
  const cheapest = vs.find((v) => v.calculated_price?.calculated_amount === price)
  return {
    id: p.id, handle: p.handle, title: p.title, subtitle: p.subtitle ?? "", href: productPath(p),
    price, compareAt: cheapest ? compareAt(cheapest) : null, colors, category: p.categories?.[0]?.handle ?? "",
    image: p.thumbnail ?? p.images?.[0]?.url ?? null,
    inStock: inStock.length > 0,
    lowStock: inStock.length > 0 && inStock.every((v) => availableQty(v) <= 3),
  }
}

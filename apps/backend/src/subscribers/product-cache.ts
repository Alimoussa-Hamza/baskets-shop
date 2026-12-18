import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

// Un produit ou une liste de prix change dans l'admin (publication, prix, promotions, photos, variantes) :
// la boutique vide son cache catalogue (sinon jusqu'à 5 minutes de décalage). Jamais bloquant : un échec est seulement journalisé.
// STOREFRONT_URL : une adresse par boutique, séparées par des virgules (une marque = un site).
export default async function handler({ event, container }: SubscriberArgs<{ id: string }>) {
  const urls = (process.env.STOREFRONT_URL ?? "").split(",").map((u) => u.trim()).filter(Boolean), secret = process.env.REVALIDATE_SECRET
  if (!urls.length || !secret) return
  await revalidate(urls, secret, event.name, container)
}

async function revalidate(urls: string[], secret: string, name: string, container: SubscriberArgs<unknown>["container"]) {
  await Promise.all(urls.map(async (url) => {
    try {
      const res = await fetch(`${url}/api/revalidate`, { method: "POST", headers: { "x-revalidate-secret": secret }, signal: AbortSignal.timeout(5_000) })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
    } catch (e) {
      container.resolve(ContainerRegistrationKeys.LOGGER).warn(`[cache boutique] ${name} non propagé à ${url} : ${(e as Error).message}`)
    }
  }))
}

export const config: SubscriberConfig = {
  event: [
    "product.created", "product.updated", "product.deleted", "product-variant.created", "product-variant.updated", "product-variant.deleted",
    // Promotions par liste de prix (soldes, prix barrés) : visibles tout de suite sur les fiches et les cartes
    "price-list.created", "price-list.updated", "price-list.deleted", "price-list.prices_added", "price-list.prices_updated", "price-list.prices_removed",
  ],
}

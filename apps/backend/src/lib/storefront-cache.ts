import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

// Vide le cache catalogue de la boutique (fiches, rayons). Jamais bloquant : un échec est seulement journalisé.
// STOREFRONT_URL : une adresse par boutique, séparées par des virgules (une marque = un site).
export async function revalidateStorefront(container: MedusaContainer, reason: string): Promise<void> {
  const urls = (process.env.STOREFRONT_URL ?? "").split(",").map((u) => u.trim()).filter(Boolean), secret = process.env.REVALIDATE_SECRET
  if (!urls.length || !secret) return
  await Promise.all(urls.map(async (url) => {
    try {
      const res = await fetch(`${url}/api/revalidate`, { method: "POST", headers: { "x-revalidate-secret": secret }, signal: AbortSignal.timeout(5_000) })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
    } catch (e) {
      container.resolve(ContainerRegistrationKeys.LOGGER).warn(`[cache boutique] ${reason} non propagé à ${url} : ${(e as Error).message}`)
    }
  }))
}

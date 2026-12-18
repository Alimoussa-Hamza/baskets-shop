import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { revalidateStorefront } from "../lib/storefront-cache"

// Un produit ou une liste de prix change dans l'admin (publication, prix, promotions, photos, variantes) :
// la boutique vide son cache catalogue (sinon jusqu'à 5 minutes de décalage).
export default async function handler({ event, container }: SubscriberArgs<{ id: string }>) {
  await revalidateStorefront(container, event.name)
}

export const config: SubscriberConfig = {
  event: [
    "product.created", "product.updated", "product.deleted", "product-variant.created", "product-variant.updated", "product-variant.deleted",
    // Promotions par liste de prix (soldes, prix barrés) : visibles tout de suite sur les fiches et les cartes
    "price-list.created", "price-list.updated", "price-list.deleted", "price-list.prices_added", "price-list.prices_updated", "price-list.prices_removed",
  ],
}

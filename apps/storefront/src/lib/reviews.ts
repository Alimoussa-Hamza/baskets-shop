import { medusa } from "./medusa"

// Avis publiés d'un produit (SLZ-6). Même étiquette de cache que le catalogue : une modération dans l'admin
// vide le cache et la fiche se met à jour.
export type PublicReview = { id: string; rating: number; title: string | null; body: string; author_name: string; verified_purchase: boolean; created_at: string; published_at: string | null }
export type ReviewSummary = { average: number; count: number }

export async function getReviews(productId: string): Promise<{ summary: ReviewSummary | null; reviews: PublicReview[] }> {
  try {
    return await medusa(`/store/products/${productId}/reviews`, { next: { revalidate: 300, tags: ["products"] } })
  } catch { return { summary: null, reviews: [] } } // avis indisponibles : la fiche s'affiche quand même
}


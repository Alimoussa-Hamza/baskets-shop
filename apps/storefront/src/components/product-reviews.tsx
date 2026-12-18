import Link from "next/link"
import type { PublicReview, ReviewSummary } from "@/lib/reviews"
import { Stars, ratingLabel } from "./stars"

const day = (iso: string) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" }).format(new Date(iso))

// Avis de la fiche produit (SLZ-6). Obligations d'information (art. L111-7-2 du Code de la consommation) :
// avis contrôlés ou non et comment, date de chaque avis, lien vers la charte. Tous les avis viennent d'acheteurs.
export function ProductReviews({ summary, reviews }: { summary: ReviewSummary | null; reviews: PublicReview[] }) {
  return (
    <section id="avis" aria-labelledby="avis-titre" className="mt-20 scroll-mt-28">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="avis-titre" className="text-2xl">Avis clients</h2>
          {summary
            ? <p className="mt-2 flex items-center gap-3"><Stars value={summary.average} className="text-xl" /><span><strong>{ratingLabel(summary.average)}</strong> sur 5 · {summary.count} avis</span></p>
            : <p className="mt-2 max-w-prose text-muted">Pas encore d'avis sur cet article. Seuls les clients qui l'ont reçu peuvent en donner un.</p>}
        </div>
        <Link href="/avis-clients" className="link text-sm">Comment nous contrôlons les avis</Link>
      </div>
      {reviews.length > 0 && (
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {reviews.map((r) => (
            <li key={r.id} className="py-5">
              <Stars value={r.rating} />
              {r.title && <p className="mt-2 font-medium">{r.title}</p>}
              <p className="mt-2 max-w-prose whitespace-pre-line">{r.body}</p>
              <p className="mt-3 text-sm text-muted">
                {r.author_name}{r.verified_purchase && <> · <span className="text-ink">Achat vérifié</span></>} · avis du {day(r.created_at)}
              </p>
            </li>))}
        </ul>)}
    </section>
  )
}

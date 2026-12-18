import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = {
  title: "Comment nous contrôlons les avis",
  description: "Qui peut donner un avis sur SILAZ, comment il est relu et publié, et pour quels motifs il peut être refusé.",
}

// Charte des avis : informations exigées par l'article L111-7-2 et D111-17 du Code de la consommation
// (avis contrôlés, procédure, délai, motifs de refus, absence de contrepartie). Les motifs reprennent
// exactement ceux proposés à la modération dans l'admin (lib/reviews.ts du backend).
const reasons = [
  "Propos injurieux, discriminatoires ou diffamatoires",
  "Sans rapport avec le produit ou la commande",
  "Contient des données personnelles (adresse, téléphone, nom d'un tiers)",
  "Publicité, lien ou démarchage",
  "Texte incompréhensible",
]

export default function AvisClientsPage() {
  return (
    <article className="mx-auto max-w-2xl space-y-8">
      <h1 className="text-[2.2rem] leading-tight md:text-[2.8rem]">Comment nous contrôlons les avis</h1>
      <section>
        <h2 className="text-xl">Qui peut donner un avis</h2>
        <p className="mt-2 text-muted">Uniquement les clients qui ont commandé l'article. Environ 10 jours après l'expédition, ils reçoivent un lien personnel par e-mail, valable 90 jours. Chaque avis publié porte donc la mention « Achat vérifié ». Il n'est pas possible de donner un avis sans commande.</p>
      </section>
      <section>
        <h2 className="text-xl">Comment l'avis est publié</h2>
        <p className="mt-2 text-muted">Chaque avis est relu par une personne de la maison avant publication, en général sous 2 jours ouvrés. Les avis sont affichés du plus récent au plus ancien, avec leur date, le nom choisi par le client et sa note. La note moyenne tient compte de tous les avis publiés.</p>
      </section>
      <section>
        <h2 className="text-xl">Pourquoi un avis peut être refusé</h2>
        <p className="mt-2 text-muted">Un avis négatif est publié comme un avis positif. Un avis n'est jamais refusé à cause de sa note, seulement pour l'un de ces motifs :</p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-muted">{reasons.map((r) => <li key={r}>{r}</li>)}</ul>
      </section>
      <section>
        <h2 className="text-xl">Aucune contrepartie</h2>
        <p className="mt-2 text-muted">Nous n'offrons ni réduction, ni cadeau, ni avantage en échange d'un avis.</p>
      </section>
      <p className="text-sm text-muted">Une question sur un avis ? <Link href="/contact" className="link">Écrivez-nous</Link>.</p>
    </article>
  )
}

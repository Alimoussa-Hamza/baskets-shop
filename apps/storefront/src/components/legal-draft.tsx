// Pages légales : BROUILLONS. Les textes (mentions légales, CGV, confidentialité, cookies, médiateur, livraison
// et retours) dépendent du statut juridique et doivent être rédigés puis relus par un professionnel.
import type { ReactNode } from "react"

export function LegalDraft({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <article className="max-w-2xl">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p role="note" className="mt-6 rounded-[8px] border border-line bg-white p-4 text-sm text-muted">
        Brouillon : ce texte reste à rédiger et à faire relire par un professionnel avant l'ouverture du site.
        Il dépend notamment du statut juridique, qui n'est pas encore choisi.
      </p>
      {children && <div className="mt-8 space-y-6 text-sm leading-relaxed [&_h2]:text-lg [&_h2]:text-ink">{children}</div>}
    </article>
  )
}

import { Fragment } from "react"
import { BRAND } from "@/lib/brand"

// Clauses propres à la marque, insérées dans les brouillons de pages légales. Les valeurs entre crochets viennent
// des variables d'environnement (lib/brand.ts) et sont à compléter avant le lancement ; textes à faire relire.

export function PersonalizedClause() {
  if (!BRAND.legal.personalizedNotice) return null
  return (
    <section>
      <h2>Articles personnalisés</h2>
      <p className="mt-2">Les articles brodés ou imprimés selon les indications du client (prénom, motif, style d'écriture, message) sont des biens confectionnés selon ses spécifications. Conformément à l'article L221-28, 3° du Code de la consommation, ils ne peuvent pas faire l'objet d'une rétractation. Le client vérifie l'orthographe saisie et l'accepte avant l'ajout au panier.</p>
      <p className="mt-2">Les garanties légales restent dues : un article non conforme à la commande (erreur de broderie par rapport à la saisie, défaut, colis endommagé) est remplacé ou remboursé. Les articles non personnalisés de la même commande restent rétractables pendant 14 jours à compter de leur réception.</p>
    </section>
  )
}

export function ProductSafetyBlock() {
  if (BRAND.id === "sneakr" && !BRAND.legal.repIds.length) return null
  return (
    <section>
      <h2>Sécurité des produits et recyclage</h2>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
        <dt className="text-muted">Personne responsable dans l'UE (règlement (UE) 2023/988)</dt><dd>{BRAND.legal.gpsrResponsible}</dd>
        <dt className="text-muted">Contact</dt><dd>{BRAND.legal.contactEmail}</dd>
        {BRAND.legal.repIds.map((r) => <Fragment key={r.label}><dt className="text-muted">Identifiant unique REP, {r.label.toLowerCase()}</dt><dd>{r.value}</dd></Fragment>)}
      </dl>
    </section>
  )
}

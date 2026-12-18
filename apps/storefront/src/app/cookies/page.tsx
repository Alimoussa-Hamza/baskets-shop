import type { Metadata } from "next"
import { LegalDraft } from "@/components/legal-draft"
import { CookieSettingsButton } from "@/components/cookie-banner"
import { analyticsConfigured } from "@/lib/analytics"

export const metadata: Metadata = { title: "Politique de cookies", robots: { index: false } }

// Inventaire factuel des cookies posés par le site (relevé dans le code le 18/12/2026). Le texte juridique
// qui l'entoure reste à rédiger et à faire relire (ticket SLZ-13).
const necessary = [
  { name: "consent", purpose: "Mémoriser vos choix sur les cookies", duration: "6 mois" },
  { name: "cart_id_silaz", purpose: "Retrouver votre panier", duration: "30 jours" },
  { name: "last_order_silaz", purpose: "Afficher la confirmation de votre commande", duration: "1 heure" },
  { name: "__stripe_mid, __stripe_sid", purpose: "Sécuriser le paiement et prévenir la fraude (Stripe), posés à l'étape de paiement", duration: "1 an, 30 minutes" },
]
const audience = [
  { name: "_pk_id", purpose: "Reconnaître un même navigateur d'une visite à l'autre (identifiant aléatoire)", duration: "13 mois" },
  { name: "_pk_ses", purpose: "Regrouper les pages d'une même visite", duration: "30 minutes" },
  { name: "_pk_ref", purpose: "Savoir de quel site vous venez (adresse sans paramètres)", duration: "6 mois" },
]

// Liste plutôt que tableau : lisible à 360 px sans défilement horizontal
function Table({ rows }: { rows: { name: string; purpose: string; duration: string }[] }) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {rows.map((r) => (
        <li key={r.name} className="py-3">
          <p className="flex flex-wrap items-baseline justify-between gap-x-4">
            <span className="font-mono text-xs text-ink">{r.name}</span>
            <span className="text-muted">Durée : {r.duration}</span>
          </p>
          <p className="mt-1">{r.purpose}</p>
        </li>))}
    </ul>
  )
}

export default function Page() {
  return (
    <LegalDraft title="Politique de cookies">
      <section>
        <h2>Cookies nécessaires</h2>
        <p className="mt-2">Toujours actifs : sans eux, le panier et le paiement ne fonctionnent pas.</p>
        <div className="mt-3"><Table rows={necessary} /></div>
      </section>
      <section>
        <h2>Mesure d'audience (avec votre accord)</h2>
        <p className="mt-2">
          {analyticsConfigured ? "Nous utilisons Matomo" : "Si la mesure d'audience est activée, nous utilisons Matomo"} pour compter les visites
          et comprendre quelles pages aident à choisir un cadeau. Ces cookies ne sont posés que si vous acceptez « Mesure d'audience ».
          Nous n'envoyons à Matomo ni votre nom, ni votre e-mail, ni votre adresse, ni le prénom à broder : seulement le chemin des pages,
          les étapes de commande et le montant des commandes. Votre adresse IP est anonymisée par Matomo.
        </p>
        <div className="mt-3"><Table rows={audience} /></div>
      </section>
      <section>
        <h2>Publicité</h2>
        <p className="mt-2">Aucun cookie publicitaire n'est utilisé aujourd'hui, même si vous l'acceptez dans le bandeau.</p>
      </section>
      <section>
        <h2>Changer d'avis</h2>
        <p className="mt-2">Vous pouvez retirer ou donner votre accord à tout moment. Si vous retirez votre accord, les cookies de mesure sont supprimés.</p>
        <p className="mt-3 [&_button]:link"><CookieSettingsButton /></p>
      </section>
    </LegalDraft>
  )
}

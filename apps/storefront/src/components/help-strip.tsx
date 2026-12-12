import Link from "next/link"
import { FREE_SHIPPING_THRESHOLD } from "@/lib/site"

// Bandeau d'aide sous les listings : personnalisation, livraison, retours (aucun chiffre inventé).
export function HelpStrip() {
  return (
    <section className="mt-16 grid gap-4 md:grid-cols-[1.4fr_1fr_1fr]" aria-label="Aide à l'achat">
      <div className="rounded-[16px] bg-ink p-7 text-paper">
        <h2 className="text-2xl">Le prénom, tel que vous l'écrivez</h2>
        <p className="mt-2 max-w-sm text-paper/85">Accents, traits d'union, majuscules : l'atelier brode exactement ce que vous saisissez, après votre vérification.</p>
      </div>
      <div className="rounded-[16px] border border-line bg-white p-7">
        <h2 className="text-lg font-semibold">Livraison</h2>
        <p className="mt-2 text-sm text-muted">Livraison en France, offerte dès {FREE_SHIPPING_THRESHOLD} € d'achat.</p>
        <Link href="/livraison-et-retours" className="link mt-4 inline-block text-sm">Délais et tarifs</Link>
      </div>
      <div className="rounded-[16px] border border-line bg-white p-7">
        <h2 className="text-lg font-semibold">Retours</h2>
        <p className="mt-2 text-sm text-muted">14 jours pour changer d'avis sur les articles non personnalisés. Un article brodé abîmé ou mal brodé est remplacé.</p>
        <Link href="/retractation" className="link mt-4 inline-block text-sm">Renoncer au contrat ici</Link>
      </div>
    </section>
  )
}

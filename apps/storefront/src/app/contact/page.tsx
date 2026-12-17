import type { Metadata } from "next"
import Link from "next/link"
import { ContactForm } from "@/components/contact-form"
import { isSubject } from "@/lib/contact"
import { BRAND } from "@/lib/brand"
import { BACKEND_URL, PUBLISHABLE_KEY } from "@/lib/site"

export const metadata: Metadata = {
  title: "Nous écrire",
  description: "Une question sur un coffret, une broderie ou une commande ? Écrivez à SILAZ, nous vous répondons rapidement.",
}

// Délai de réponse : source unique côté backend (CONTACT_REPLY_DELAY), relu toutes les heures
async function replyDelay(): Promise<string> {
  try {
    const r = await fetch(`${BACKEND_URL}/store/contact`, { headers: { "x-publishable-api-key": PUBLISHABLE_KEY }, next: { revalidate: 3600 } })
    if (r.ok) return ((await r.json()) as { reply_delay: string }).reply_delay
  } catch {}
  return "sous 2 jours ouvrés"
}

const quick = [
  { q: "Où en est ma commande ?", href: "/suivi", a: "Suivez la broderie puis le colis" },
  { q: "Quand vais-je le recevoir ?", href: "/livraison-et-retours", a: "Délais et tarifs de livraison" },
  { q: "Quels prénoms peut-on broder ?", href: "/#faq", a: "Les réponses aux questions fréquentes" },
  { q: "Je change d'avis", href: "/retractation", a: "Renoncer au contrat (articles non brodés)" },
]

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ sujet?: string; commande?: string }> }) {
  const { sujet, commande } = await searchParams
  const delay = await replyDelay()
  const email = BRAND.legal.contactEmail.includes("@") ? BRAND.legal.contactEmail : null
  return (
    <section className="mx-auto grid max-w-[1100px] gap-12 md:grid-cols-[1fr_340px] md:gap-16">
      <div>
        <h1 className="text-[2.2rem] leading-tight md:text-[2.8rem]">Nous écrire</h1>
        <p className="mt-3 max-w-prose text-muted">Une question sur un coffret, un prénom à faire broder ou une commande en cours : écrivez-nous, une personne de la maison vous répond {delay}.</p>
        <div className="mt-8">
          <ContactForm replyDelay={delay} fallbackEmail={email}
            initialSubject={isSubject(sujet) ? sujet : "avant_achat"}
            initialOrder={/^\d{1,9}$/.test(commande ?? "") ? commande : ""} />
        </div>
      </div>
      <aside aria-labelledby="reponses" className="md:pt-24">
        <h2 id="reponses" className="font-display text-2xl">Peut-être déjà la réponse</h2>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {quick.map((x) => (
            <li key={x.href}><Link href={x.href} className="block py-4 hover:text-accent">
              <span className="block">{x.q}</span><span className="block text-sm text-muted">{x.a}</span></Link></li>))}
        </ul>
        {email && <p className="mt-6 text-sm text-muted">Vous préférez votre messagerie ? <a href={`mailto:${email}`} className="link">{email}</a></p>}
      </aside>
    </section>
  )
}

import Link from "next/link"
import { SITE_NAME, TAGLINE } from "@/lib/site"
import { BRAND } from "@/lib/brand"
import { Logo } from "./logo"
import { CookieSettingsButton } from "./cookie-banner"

export function Footer() {
  const col = "space-y-2 text-sm"
  const h = "mb-3 font-display text-base text-ink"
  return (
    <footer className="mt-24 border-t border-line bg-paper">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-12 md:grid-cols-4">
        <div>
          <Logo name={SITE_NAME} className="block h-12 w-auto" />
          <p className="mt-3 max-w-xs text-sm text-muted">{TAGLINE}. Fabriqués à la commande, livrés en France.</p>
        </div>
        <nav aria-label="Boutique"><h2 className={h}>Boutique</h2>
          <ul className={col}>
            {Object.entries(BRAND.rayons).map(([slug, r]) => <li key={slug}><Link href={`/${slug}`} className="hover:text-accent">{r.label}</Link></li>)}
            {Object.keys(BRAND.rayons).flatMap((slug) => Object.entries(BRAND.categoryLabel).map(([c, label]) => (
              <li key={`${slug}/${c}`}><Link href={`/${slug}/${c}`} className="hover:text-accent">{label}</Link></li>)))}
          </ul></nav>
        <nav aria-label="Aide"><h2 className={h}>Aide</h2>
          <ul className={col}>
            <li><Link href="/suivi" className="hover:text-accent">Suivre ma commande</Link></li>
            <li><Link href="/contact" className="hover:text-accent">Nous écrire</Link></li>
            <li><Link href="/livraison-et-retours" className="hover:text-accent">Livraison et retours</Link></li>
            <li><Link href="/avis-clients" className="hover:text-accent">Avis clients : notre charte</Link></li>
            {/* Obligation : fonctionnalité de rétractation visible en permanence, sans compte */}
            <li><Link href="/retractation" className="link font-medium">Renoncer au contrat ici (rétractation)</Link></li>
          </ul></nav>
        <nav aria-label="Informations légales"><h2 className={h}>Légal</h2>
          <ul className={col}>
            <li><Link href="/mentions-legales" className="hover:text-accent">Mentions légales</Link></li>
            <li><Link href="/cgv" className="hover:text-accent">CGV</Link></li>
            <li><Link href="/confidentialite" className="hover:text-accent">Confidentialité</Link></li>
            <li><Link href="/cookies" className="hover:text-accent">Cookies</Link></li>
            <li><Link href="/mediateur" className="hover:text-accent">Médiateur</Link></li>
            <li><CookieSettingsButton /></li>
          </ul></nav>
      </div>
      <p className="border-t border-line px-4 py-5 text-center text-xs text-muted">© {new Date().getFullYear()} {SITE_NAME}. Tous droits réservés.</p>
    </footer>
  )
}

import Link from "next/link"
import { SITE_NAME, FREE_SHIPPING_THRESHOLD } from "@/lib/site"
import { GENRES, eur, productPath } from "@/lib/catalog"
import { CATEGORY_LABEL } from "@/lib/content"
import { listProducts, medusa } from "@/lib/medusa"
import { CartLink } from "./cart-link"
import { MobileMenu, type MenuSection } from "./mobile-menu"
import { BRAND } from "@/lib/brand"
import { Logo } from "./logo"

const navLink = "relative py-3 after:absolute after:inset-x-0 after:bottom-2 after:h-0.5 after:origin-left after:scale-x-0 after:bg-accent after:transition-transform hover:after:scale-x-100"

// Rubriques du menu mobile : genres, puis catégories ayant au moins un produit (même source que le sitemap).
async function menuSections(): Promise<MenuSection[]> {
  let paths: string[] = []
  try { paths = (await listProducts()).map(productPath) } catch { /* backend indisponible : genres seuls */ }
  return Object.entries(GENRES).map(([slug, g]) => ({
    label: BRAND.id === "sneakr" ? g.label.replace("Baskets ", "").replace(/^./, (c) => c.toUpperCase()) : g.label,
    href: `/${slug}`,
    links: [...new Set(paths.filter((p) => p.startsWith(`/${slug}/`)).map((p) => p.split("/")[2]))]
      .map((c) => ({ label: CATEGORY_LABEL[c] ?? c, href: `/${slug}/${c}` })),
  }))
}

type Campaign = { text: string; link: string | null; ends_at: string | null }
// Bandeau d'offre géré dans l'admin (« Offre en cours ») ; relu toutes les minutes, jamais bloquant
async function campaign(): Promise<Campaign | null> {
  try { return (await medusa<{ campaign: Campaign | null }>("/store/campaign", { next: { revalidate: 60, tags: ["campaign"] } })).campaign }
  catch { return null }
}
const endsLabel = (iso: string) => `jusqu'au ${new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" }).format(new Date(iso))}`

export async function Header() {
  const [sections, offer] = await Promise.all([menuSections(), campaign()])
  const messages = BRAND.marquee.map((m) => m.replace(/dès \d+ €/, `dès ${eur(FREE_SHIPPING_THRESHOLD).replace(",00", "")}`))
  return (
    <>
      {offer && (
        <div className="bg-accent px-4 py-2.5 text-center text-xs font-semibold uppercase tracking-[0.14em] text-white">
          {offer.link
            ? <Link href={offer.link} className="underline-offset-4 hover:underline">{offer.text} <span aria-hidden="true">→</span></Link>
            : offer.text}
          {offer.ends_at && <span className="ml-2 font-medium normal-case tracking-normal text-white/80">{endsLabel(offer.ends_at)}</span>}
        </div>)}
      {/* Bandeau défilant (référence : Axel Arigato) ; contenu doublé pour une boucle continue, lu une seule fois */}
      <div className={BRAND.id === "sneakr" ? "overflow-hidden bg-[#e7ecff] py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink" : "overflow-hidden bg-ink py-2 text-[13px] text-paper"}>
        <p className="sr-only">{messages.join(" · ")}</p>
        <div aria-hidden="true" className="animate-marquee flex w-max">
          {[0, 1].map((k) => (
            <span key={k} className="flex shrink-0">
              {[...messages, ...messages].map((m, i) => <span key={i} className="flex items-center px-8"><span className="mr-8 text-accent">●</span>{m}</span>)}
            </span>))}
        </div>
      </div>
      {/* Barre collante : reste accessible au défilement, fond translucide */}
      <header className="sticky top-0 z-40 border-b border-line bg-paper/85 backdrop-blur-md">
        <div className="mx-auto grid h-16 max-w-[1200px] grid-cols-[1fr_auto_1fr] items-center px-4">
          <div className="flex items-center">
            <MobileMenu sections={sections} sizeGuide={BRAND.hasSizes} />
            <nav aria-label="Principal" className="hidden items-center gap-6 text-sm font-medium uppercase tracking-wide md:flex">
              {sections.map((s) => <Link key={s.href} href={s.href} className={navLink}>{BRAND.hasSizes ? "Tous les modèles" : "Tout voir"}</Link>)}
              {sections.flatMap((s) => s.links).map((l) => <Link key={l.href} href={l.href} className={navLink}>{l.label}</Link>)}
              {BRAND.hasSizes && <Link href="/guide-des-tailles" className={navLink}>Guide des tailles</Link>}
            </nav>
          </div>
          <Link href="/" className="font-display text-2xl font-bold tracking-tight" aria-label={`${SITE_NAME}, accueil`}>
            {BRAND.id === "sneakr" ? <>{SITE_NAME}<span className="text-accent">.</span></> : <Logo name={SITE_NAME} />}
          </Link>
          <div className="flex items-center justify-end"><CartLink /></div>
        </div>
      </header>
    </>
  )
}

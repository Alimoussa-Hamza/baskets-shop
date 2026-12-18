import type { Metadata } from "next"
import Link from "next/link"
import { notFound, permanentRedirect } from "next/navigation"
import { getProduct, listProducts } from "@/lib/medusa"
import { GENRES, compareAt, eur, minPrice, optionValue, productPath, toCard, deliveryDays } from "@/lib/catalog"
import { CATEGORY_LABEL } from "@/lib/content"
import { ProductCard } from "@/components/product-card"
import { JsonLd } from "@/components/json-ld"
import { FREE_SHIPPING_THRESHOLD, SITE_URL } from "@/lib/site"
import { productJsonLd, breadcrumbJsonLd } from "@/lib/jsonld"
import { pageMeta } from "@/lib/seo"
import { BRAND } from "@/lib/brand"
import { readConfig } from "@/lib/personalization"
import { MadeToOrderProduct, type MadeVariant } from "@/components/made-to-order-product"
import { ProductReviews } from "@/components/product-reviews"
import { getReviews } from "@/lib/reviews"

export const revalidate = 300

export async function generateStaticParams() {
  try {
    return (await listProducts()).map((p) => {
      const [, genre, category, handle] = productPath(p).split("/")
      return { genre, category, handle }
    })
  } catch { return [] } // pages générées à la demande (ISR) si le backend n'est pas joignable au build
}

type P = { params: Promise<{ genre: string; category: string; handle: string }> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { handle } = await params
  const p = await getProduct(handle)
  if (!p) return {}
  return pageMeta({
    title: `${p.title} – ${p.subtitle ?? BRAND.tagline}`,
    description: `${p.title} à ${eur(minPrice(p))} : ${p.subtitle ?? BRAND.tagline}. Fabrication et livraison en ${deliveryDays(p.metadata)} jours ouvrés.`,
    path: productPath(p),
    images: (p.images ?? []).map((i) => i.url).slice(0, 1),
  })
}

export default async function ProductPage({ params }: P) {
  const { genre, category, handle } = await params
  const p = await getProduct(handle)
  if (!p) notFound()
  const canonical = productPath(p)
  if (canonical !== `/${genre}/${category}/${handle}`) permanentRedirect(canonical) // une seule URL par produit
  return <ArticlePage p={p} genre={genre} category={category} catLabel={CATEGORY_LABEL[category] ?? category} canonical={canonical} />
}

type MP = { p: NonNullable<Awaited<ReturnType<typeof getProduct>>>; genre: string; category: string; catLabel: string; canonical: string }

// Article fabriqué à la commande (éventuellement personnalisé) : aperçu et choix, puis blocs d'information
async function ArticlePage({ p, genre, category, catLabel, canonical }: MP) {
  const g = GENRES[genre]
  const config = readConfig(p.metadata)
  const variants: MadeVariant[] = (p.variants ?? []).flatMap((v) => {
    const color = optionValue(v, "Couleur") ?? v.title; const price = v.calculated_price?.calculated_amount
    return typeof price === "number" ? [{ id: v.id, color, price, compareAt: compareAt(v) }] : []
  })
  const text = (k: string) => (typeof p.metadata?.[k] === "string" && (p.metadata[k] as string).trim() ? (p.metadata[k] as string) : null)
  const delivery = deliveryDays(p.metadata)
  const [all, reviews] = await Promise.all([listProducts(), getReviews(p.id)])
  const others = all.filter((o) => o.id !== p.id).slice(0, 4)
  const detail = "border-t border-line py-4"
  return (
    <>
      <JsonLd data={productJsonLd({
        name: p.title, description: p.description ?? p.title, images: (p.images ?? []).map((i) => i.url), brand: BRAND.name, sku: p.variants?.[0]?.sku ?? p.id,
        priceEur: minPrice(p), inStock: variants.length > 0, url: `${SITE_URL}${canonical}`,
        rating: reviews.summary ? { value: reviews.summary.average, count: reviews.summary.count } : undefined,
      })} />
      <JsonLd data={breadcrumbJsonLd([
        { name: "Accueil", url: SITE_URL }, { name: g.label, url: `${SITE_URL}/${genre}` },
        { name: catLabel, url: `${SITE_URL}/${genre}/${category}` }, { name: p.title, url: `${SITE_URL}${canonical}` }])} />
      <nav aria-label="Fil d'Ariane" className="text-sm text-muted">
        <Link href="/" className="hover:text-accent">Accueil</Link> <span aria-hidden="true">›</span>{" "}
        <Link href={`/${genre}`} className="hover:text-accent">{g.label}</Link> <span aria-hidden="true">›</span>{" "}
        <Link href={`/${genre}/${category}`} className="hover:text-accent">{catLabel}</Link> <span aria-hidden="true">›</span> <span className="text-ink">{p.title}</span>
      </nav>

      <MadeToOrderProduct rating={reviews.summary} title={p.title} subtitle={p.subtitle} handle={p.handle} variants={variants} config={config} delivery={delivery} freeShippingFrom={FREE_SHIPPING_THRESHOLD}>
        <div className="mt-8 text-sm">
          <details open className={detail}><summary className="cursor-pointer font-medium">Description</summary>
            <p className="mt-3 text-muted">{p.description ?? "Description à rédiger."}</p></details>
          {(text("composition") || text("care")) && (
            <details className={detail}><summary className="cursor-pointer font-medium">Composition et entretien</summary>
              <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
                {text("composition") && <><dt className="text-muted">Composition</dt><dd>{text("composition")}</dd></>}
                {text("care") && <><dt className="text-muted">Entretien</dt><dd>{text("care")}</dd></>}
              </dl></details>)}
          {text("safety") && (
            <details className={detail}><summary className="cursor-pointer font-medium">Sécurité de l'enfant</summary>
              <p className="mt-3 text-muted">{text("safety")}</p></details>)}
          <details className={detail}><summary className="cursor-pointer font-medium">Fabrication, livraison et retours</summary>
            <p className="mt-3 text-muted">
              Fabriqué à la commande, puis livré en France : {delivery} jours ouvrés au total. Livraison offerte dès {eur(FREE_SHIPPING_THRESHOLD)} d'achat.{" "}
              {config
                ? "Un article personnalisé ne peut pas faire l'objet d'une rétractation (article L221-28, 3° du Code de la consommation) ; s'il arrive abîmé ou avec une erreur de notre part, nous le remplaçons (garantie légale de conformité)."
                : <>Vous disposez de 14 jours après réception pour vous rétracter : <Link href="/retractation" className="link">renoncer au contrat ici</Link>.</>}
            </p></details>
          <details className={detail}><summary className="cursor-pointer font-medium">Informations sur le produit</summary>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
              <dt className="text-muted">Marque</dt><dd>{BRAND.name}</dd>
              <dt className="text-muted">Référence</dt><dd>{p.variants?.[0]?.sku ?? "—"}</dd>
              <dt className="text-muted">Responsable dans l'UE</dt><dd>{BRAND.legal.gpsrResponsible}</dd>
              <dt className="text-muted">Contact</dt><dd>{BRAND.legal.contactEmail}</dd>
            </dl></details>
          <p className="pt-4 text-sm text-muted">Une question sur cet article ? <Link href="/contact?sujet=avant_achat" className="link">Écrivez-nous</Link></p>
        </div>
      </MadeToOrderProduct>

      <ProductReviews summary={reviews.summary} reviews={reviews.reviews} />

      {others.length > 0 && (
        <section aria-labelledby="similaires" className="mt-20">
          <h2 id="similaires" className="text-2xl">Pour compléter</h2>
          <ul className="gallery mt-6 grid-cols-2 lg:grid-cols-4">{others.map((o) => <li key={o.id}><ProductCard c={toCard(o)} /></li>)}</ul>
        </section>)}
    </>
  )
}

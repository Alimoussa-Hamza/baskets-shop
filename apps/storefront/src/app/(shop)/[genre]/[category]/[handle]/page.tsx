import type { Metadata } from "next"
import Link from "next/link"
import { notFound, permanentRedirect } from "next/navigation"
import { getProduct, listProducts } from "@/lib/medusa"
import { GENRES, eur, minPrice, optionValue, productPath, toCard, genreSlug, compareAt, deliveryDays } from "@/lib/catalog"
import { CATEGORY_LABEL } from "@/lib/content"
import { ProductForm, type VariantLite } from "@/components/product-form"
import { ProductImage } from "@/components/product-image"
import { ProductColorProvider, ProductMainImage } from "@/components/product-color"
import { ProductCard } from "@/components/product-card"
import { JsonLd } from "@/components/json-ld"
import { SITE_URL } from "@/lib/site"
import { productJsonLd, breadcrumbJsonLd } from "@/lib/jsonld"
import { pageMeta } from "@/lib/seo"
import { BRAND } from "@/lib/brand"
import { FREE_SHIPPING_THRESHOLD } from "@/lib/site"
import { readConfig } from "@/lib/personalization"
import { MadeToOrderProduct, type MadeVariant } from "@/components/made-to-order-product"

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
    description: BRAND.hasSizes
      ? `${p.title} à ${eur(minPrice(p))} : tailles ${GENRES[genreSlug(p.metadata?.gender)].label.toLowerCase()}, livraison ${deliveryDays(p.metadata)} jours ouvrés, retours sous 14 jours.`
      : `${p.title} à ${eur(minPrice(p))} : ${p.subtitle ?? BRAND.tagline}. Fabrication et livraison en ${deliveryDays(p.metadata)} jours ouvrés.`,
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

  const variants: VariantLite[] = (p.variants ?? []).flatMap((v) => {
    const size = optionValue(v, "Taille"); const color = optionValue(v, "Couleur"); const price = v.calculated_price?.calculated_amount
    return size && color && typeof price === "number" ? [{ id: v.id, size, color, qty: v.inventory_quantity ?? 0, price, compareAt: compareAt(v) }] : []
  })
  const g = GENRES[genre]
  const catLabel = CATEGORY_LABEL[category] ?? category
  // Article sans pointures (fabriqué à la commande, éventuellement personnalisé) : parcours dédié
  if (!p.options?.some((o) => o.title === "Taille")) return <MadeToOrderPage p={p} genre={genre} category={category} catLabel={catLabel} canonical={canonical} />
  const fit = typeof p.metadata?.fit_note === "string" ? p.metadata.fit_note : undefined
  const brand = typeof p.metadata?.brand === "string" ? p.metadata.brand : "—"
  const others = (await listProducts()).filter((o) => o.id !== p.id && o.metadata?.gender === p.metadata?.gender).slice(0, 4)
  const images = (p.images ?? []).map((i) => i.url)
  // Photo propre à chaque coloris (métadonnée « image » des variantes, posée à l'import CJ)
  const byColor: Record<string, string> = {}
  for (const v of p.variants ?? []) { const c = optionValue(v, "Couleur"); const img = v.metadata?.image; if (c && typeof img === "string" && !byColor[c]) byColor[c] = img }

  return (
    <>
      <JsonLd data={productJsonLd({
        name: p.title, description: p.description ?? p.title, images, brand, sku: p.variants?.[0]?.sku ?? p.id,
        priceEur: minPrice(p), inStock: variants.some((v) => v.qty > 0), url: `${SITE_URL}${canonical}`,
        // gtin / mpn : à renseigner depuis le fournisseur (champs vides = non exposés, jamais inventés)
      })} />
      <JsonLd data={breadcrumbJsonLd([
        { name: "Accueil", url: SITE_URL }, { name: g.label, url: `${SITE_URL}/${genre}` },
        { name: catLabel, url: `${SITE_URL}/${genre}/${category}` }, { name: p.title, url: `${SITE_URL}${canonical}` }])} />

      <nav aria-label="Fil d'Ariane" className="text-sm text-muted">
        <Link href="/" className="hover:text-accent">Accueil</Link> <span aria-hidden="true">›</span>{" "}
        <Link href={`/${genre}`} className="hover:text-accent">{g.label}</Link> <span aria-hidden="true">›</span>{" "}
        <Link href={`/${genre}/${category}`} className="hover:text-accent">{catLabel}</Link> <span aria-hidden="true">›</span> <span className="text-ink">{p.title}</span>
      </nav>

      {/* Même couleur initiale que ProductForm : la première en stock */}
      <ProductColorProvider initial={[...new Set(variants.map((v) => v.color))].find((c) => variants.some((v) => v.color === c && v.qty > 0)) ?? variants[0]?.color ?? null}>
      <div className="mt-6 grid gap-10 md:grid-cols-[1fr_340px] lg:grid-cols-[1fr_420px]">
        <div className="grid grid-cols-2 gap-3">
          <div className="relative col-span-2 aspect-[4/5] overflow-hidden rounded-[12px]"><ProductMainImage src={images[0] ?? null} alt={p.title} byColor={byColor} /></div>
          {images.slice(1, 5).map((src, i) => <div key={src} className="relative aspect-[4/5] overflow-hidden rounded-[12px]"><ProductImage src={src} alt={`${p.title}, vue ${i + 2}`} sizes="30vw" /></div>)}
        </div>

        <div className="md:sticky md:top-24 md:self-start">
          <p className="text-xs uppercase tracking-[0.14em] text-muted">{p.subtitle}</p>
          <h1 className="mt-1 text-3xl font-bold">{p.title}</h1>
          <ProductForm variants={variants} fitNote={fit} delivery={deliveryDays(p.metadata)} />

          <div className="mt-8 divide-y divide-line rounded-[12px] border border-line bg-white">
            <details open className="p-4"><summary className="cursor-pointer font-medium">Description</summary>
              <p className="mt-3 text-sm text-muted">{p.description ?? "Description à rédiger."}</p></details>
            <details className="p-4"><summary className="cursor-pointer font-medium">Caractéristiques</summary>
              <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">{brand !== "—" && <><dt className="text-muted">Marque</dt><dd>{brand}</dd></>}<dt className="text-muted">Rayon</dt><dd>{g.label}</dd>{fit && <><dt className="text-muted">Coupe</dt><dd>{fit}</dd></>}<dt className="text-muted">Pointures</dt><dd>{[...new Set(variants.map((v) => v.size))].sort((a, b) => Number(a) - Number(b)).filter((_, i, a) => i === 0 || i === a.length - 1).join(" à ")}</dd><dt className="text-muted">Livraison</dt><dd>{deliveryDays(p.metadata)} jours ouvrés</dd></dl></details>
            <details className="p-4"><summary className="cursor-pointer font-medium">Livraison et retours</summary>
              <p className="mt-3 text-sm text-muted">Livraison en France sous {deliveryDays(p.metadata)} jours ouvrés. Vous disposez de 14 jours après réception pour vous rétracter : <Link href="/retractation" className="link">renoncer au contrat ici</Link>.</p></details>
          </div>
        </div>
      </div>
      </ProductColorProvider>

      <section aria-labelledby="avis" className="mt-16 border-t border-line pt-10">
        <h2 id="avis" className="text-2xl font-semibold">Avis clients</h2>
        <p className="mt-3 text-sm text-muted">Aucun avis pour le moment.</p>
      </section>

      {others.length > 0 && (
        <section aria-labelledby="similaires" className="mt-16">
          <h2 id="similaires" className="text-2xl font-semibold">Vous aimerez aussi</h2>
          <ul className="gallery mt-6 grid-cols-2 lg:grid-cols-4">{others.map((o) => <li key={o.id}><ProductCard c={toCard(o)} /></li>)}</ul>
        </section>)}
    </>
  )
}

type MP = { p: NonNullable<Awaited<ReturnType<typeof getProduct>>>; genre: string; category: string; catLabel: string; canonical: string }

async function MadeToOrderPage({ p, genre, category, catLabel, canonical }: MP) {
  const g = GENRES[genre]
  const config = readConfig(p.metadata)
  const variants: MadeVariant[] = (p.variants ?? []).flatMap((v) => {
    const color = optionValue(v, "Couleur") ?? v.title; const price = v.calculated_price?.calculated_amount
    return typeof price === "number" ? [{ id: v.id, color, price }] : []
  })
  const text = (k: string) => (typeof p.metadata?.[k] === "string" && (p.metadata[k] as string).trim() ? (p.metadata[k] as string) : null)
  const delivery = deliveryDays(p.metadata)
  const others = (await listProducts()).filter((o) => o.id !== p.id).slice(0, 4)
  const detail = "border-t border-line py-4"
  return (
    <>
      <JsonLd data={productJsonLd({
        name: p.title, description: p.description ?? p.title, images: (p.images ?? []).map((i) => i.url), brand: BRAND.name, sku: p.variants?.[0]?.sku ?? p.id,
        priceEur: minPrice(p), inStock: variants.length > 0, url: `${SITE_URL}${canonical}`,
      })} />
      <JsonLd data={breadcrumbJsonLd([
        { name: "Accueil", url: SITE_URL }, { name: g.label, url: `${SITE_URL}/${genre}` },
        { name: catLabel, url: `${SITE_URL}/${genre}/${category}` }, { name: p.title, url: `${SITE_URL}${canonical}` }])} />
      <nav aria-label="Fil d'Ariane" className="text-sm text-muted">
        <Link href="/" className="hover:text-accent">Accueil</Link> <span aria-hidden="true">›</span>{" "}
        <Link href={`/${genre}`} className="hover:text-accent">{g.label}</Link> <span aria-hidden="true">›</span>{" "}
        <Link href={`/${genre}/${category}`} className="hover:text-accent">{catLabel}</Link> <span aria-hidden="true">›</span> <span className="text-ink">{p.title}</span>
      </nav>

      <MadeToOrderProduct title={p.title} subtitle={p.subtitle} handle={p.handle} variants={variants} config={config} delivery={delivery} freeShippingFrom={FREE_SHIPPING_THRESHOLD}>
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
        </div>
      </MadeToOrderProduct>

      {others.length > 0 && (
        <section aria-labelledby="similaires" className="mt-20">
          <h2 id="similaires" className="text-2xl">Pour compléter</h2>
          <ul className="gallery mt-6 grid-cols-2 lg:grid-cols-4">{others.map((o) => <li key={o.id}><ProductCard c={toCard(o)} /></li>)}</ul>
        </section>)}
    </>
  )
}

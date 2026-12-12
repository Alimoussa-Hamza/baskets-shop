import Link from "next/link"
import { listProducts } from "@/lib/medusa"
import { GENRES, eur, longestDelivery, minPrice, productPath, toCard } from "@/lib/catalog"
import { FREE_SHIPPING_THRESHOLD } from "@/lib/site"
import { ProductCard } from "./product-card"
import { CraftArt } from "./craft-art"
import { NameHero } from "./name-hero"

// Accueil SILAZ, maison de naissance. L'élément marquant est le héros (prénom brodé en direct, cadre en arche) ;
// les sections suivantes restent calmes : beaucoup d'air, une seule idée chacune.
const occasions = [
  { title: "La naissance", text: "Le tout premier cadeau à son nom, pour l'accueillir." },
  { title: "La visite à la maternité", text: "Celui qu'on apporte quand on vient le rencontrer." },
  { title: "La baby shower", text: "Le paquet que tout le monde voudra voir ouvrir." },
  { title: "Le baptême", text: "Un souvenir de la journée, qui sert vraiment." },
  { title: "La rentrée à la crèche", text: "Son pochon à son nom, que personne ne confondra." },
]

const steps = [
  { title: "Choisissez sa couleur", text: "Sauge, sable, rose ou orage, et un petit motif brodé si vous le souhaitez." },
  { title: "Écrivez son prénom", text: "Il se brode sous vos yeux dans l'aperçu. Vous le relisez, accents compris." },
  { title: "Nous le brodons pour vous", text: "Chaque coffret est réalisé à la commande, d'après votre saisie exacte." },
]

const faq = [
  { q: "Combien de temps pour le recevoir ?", a: "Comptez 4 à 6 jours ouvrés entre votre commande et l'arrivée du colis en France : le temps de broder son prénom, puis de l'expédier. La livraison est offerte dès 70 € d'achat." },
  { q: "Quels prénoms peut-on faire broder ?", a: "Tous les prénoms de 2 à 18 caractères : accents français, prénoms composés avec un tiret ou un espace (Jean-Baptiste, Anne Sophie). Les chiffres et les emojis ne se brodent pas." },
  { q: "L'aperçu correspond-il au rendu final ?", a: "Il vous montre le prénom, le motif et l'écriture choisis. L'atelier ajuste ensuite la taille et la place exactes de la broderie, pour un rendu harmonieux sur la capuche et le pochon." },
  { q: "Et si je change d'avis ?", a: "Un article brodé à son prénom est unique : il ne peut pas faire l'objet d'une rétractation (article L221-28, 3° du Code de la consommation). Mais s'il arrive abîmé ou avec une erreur de notre part, nous le refaisons : c'est la garantie légale de conformité. Les articles sans broderie, comme les lingettes, restent rétractables 14 jours." },
  { q: "Est-ce adapté à un tout-petit ?", a: "Oui : la cape n'a aucun cordon coulissant et le pochon se ferme par une glissière, sans lien qui puisse serrer. La composition et l'entretien sont indiqués sur chaque fiche." },
]

export async function SilazHome() {
  const products = await listProducts()
  const cards = products.map(toCard)
  const duo = products.find((p) => p.handle.includes("coffret")) ?? products[0]
  const delivery = longestDelivery(products.map((p) => p.metadata))
  const rayon = Object.keys(GENRES)[0]
  const duoHref = duo ? productPath(duo) : `/${rayon}`
  return (
    <>
      <NameHero productHref={duoHref} price={duo ? eur(minPrice(duo)) : null} />

      <section aria-labelledby="occasions" className="mx-[calc(50%-50vw)] bg-[color-mix(in_srgb,var(--color-sable)_45%,var(--color-paper))]">
        <div className="mx-auto max-w-[1200px] px-4 py-16 md:py-20">
          <h2 id="occasions" className="max-w-xl text-[2rem] leading-tight md:text-[2.6rem]">Pour ses tout premiers moments</h2>
          <ul className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-5">
            {occasions.map((o) => (
              <li key={o.title} className="border-t border-ink/15 pt-5">
                <h3 className="text-xl">{o.title}</h3>
                <p className="mt-2 text-muted">{o.text}</p>
              </li>))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="coffret" className="mt-20 grid items-center gap-12 md:mt-28 md:grid-cols-2 md:gap-20">
        <div className="arch mx-auto w-full max-w-[440px] bg-[color-mix(in_srgb,var(--color-rose)_30%,var(--color-paper))] px-6 pb-4 pt-16">
          <CraftArt kind="duo" color="Beige Sable" name="Éléa" motif="etoile" font="classique" className="w-full" label="La cape de bain et le pochon, brodés au prénom Éléa" />
        </div>
        <div>
          <h2 id="coffret" className="text-[2rem] leading-tight md:text-[2.6rem]">Ce que l'on découvre en ouvrant le coffret</h2>
          <dl className="mt-8 space-y-7">
            <div><dt className="font-display text-xl">La cape de bain à capuche</dt>
              <dd className="mt-1.5 max-w-md text-muted">Pour l'envelopper tout chaud à la sortie du bain. Son prénom est brodé sur la capuche, avec le petit motif que vous avez choisi.</dd></div>
            <div><dt className="font-display text-xl">Le pochon assorti</dt>
              <dd className="mt-1.5 max-w-md text-muted">Pour la crèche, la nounou ou le doudou : ses petites affaires, à son nom. Fermé par une glissière, sans cordon.</dd></div>
            <div><dt className="font-display text-xl">Votre mot, si vous le souhaitez</dt>
              <dd className="mt-1.5 max-w-md text-muted">Quelques lignes de vous, imprimées sur une carte et glissées dans le colis.</dd></div>
          </dl>
          <Link href={duoHref} className="btn-primary mt-9">Créer son coffret</Link>
        </div>
      </section>

      <section aria-labelledby="etapes" className="mt-24 md:mt-32">
        <h2 id="etapes" className="text-[2rem] leading-tight md:text-[2.6rem]">Son coffret, en trois gestes</h2>
        <ol className="mt-10 grid gap-10 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title}>
              <span className="font-display text-5xl text-[var(--color-terre)]" aria-hidden="true">{i + 1}</span>
              <h3 className="mt-3 text-xl">{s.title}</h3>
              <p className="mt-2 max-w-xs text-muted">{s.text}</p>
            </li>))}
        </ol>
        <p className="mt-10 text-muted">Brodé puis livré chez vous en {delivery} jours ouvrés. Livraison offerte dès {eur(FREE_SHIPPING_THRESHOLD)}.</p>
      </section>

      <section aria-labelledby="articles" className="mt-24 md:mt-32">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="articles" className="text-[2rem] leading-tight md:text-[2.6rem]">Le coffret et ses compagnons</h2>
          <Link href={`/${rayon}`} className="link">Tout voir</Link>
        </div>
        <ul className="gallery mt-8 grid-cols-2 lg:grid-cols-4">{cards.map((c, i) => <li key={c.id}><ProductCard c={c} priority={i < 2} /></li>)}</ul>
      </section>

      <section aria-labelledby="promesses" className="mx-[calc(50%-50vw)] mt-24 bg-[color-mix(in_srgb,var(--color-sauge)_35%,var(--color-paper))] md:mt-32">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-16 md:grid-cols-3 md:py-20">
          <h2 id="promesses" className="sr-only">Nos engagements</h2>
          <div><p className="font-display text-2xl">Brodé tel que vous l'écrivez</p>
            <p className="mt-2 text-muted">Majuscules, accents, traits d'union : nous reproduisons votre saisie, lettre par lettre.</p></div>
          <div><p className="font-display text-2xl">Pensé pour les tout-petits</p>
            <p className="mt-2 text-muted">Aucun cordon coulissant, une glissière sur le pochon, et l'entretien indiqué sur chaque fiche.</p></div>
          <div><p className="font-display text-2xl">Chez vous en {delivery} jours</p>
            <p className="mt-2 text-muted">Brodé à la commande puis expédié en France, avec votre carte si vous l'avez ajoutée.</p></div>
        </div>
      </section>

      <section aria-labelledby="faq" className="mt-24 max-w-3xl md:mt-32">
        <h2 id="faq" className="text-[2rem] leading-tight md:text-[2.6rem]">Vos questions</h2>
        <div className="mt-8 divide-y divide-line border-y border-line">
          {faq.map((f) => (
            <details key={f.q} className="group py-5">
              <summary className="cursor-pointer list-none text-lg marker:hidden">
                <span className="flex items-center justify-between gap-6">{f.q}<span aria-hidden="true" className="text-2xl leading-none text-muted transition-transform group-open:rotate-45">+</span></span>
              </summary>
              <p className="mt-3 max-w-2xl text-muted">{f.a}</p>
            </details>))}
        </div>
      </section>
    </>
  )
}

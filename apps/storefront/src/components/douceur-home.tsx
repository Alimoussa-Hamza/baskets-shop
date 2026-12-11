import Link from "next/link"
import { listProducts } from "@/lib/medusa"
import { GENRES, eur, longestDelivery, minPrice, productPath, toCard } from "@/lib/catalog"
import { FREE_SHIPPING_THRESHOLD } from "@/lib/site"
import { ProductCard } from "./product-card"
import { CraftArt } from "./craft-art"
import { NameHero } from "./name-hero"

// Accueil Douceur d'Atelier. L'élément marquant est le héros (prénom brodé en direct) ; le reste reste sobre.
const steps = [
  { title: "Vous choisissez", text: "Le coloris, le motif et le style d'écriture, avec l'aperçu sous les yeux." },
  { title: "Vous écrivez le prénom", text: "Tel qu'il doit être brodé, accents et traits d'union compris, puis vous le vérifiez." },
  { title: "L'atelier brode", text: "Chaque coffret est fabriqué à la commande, d'après votre saisie exacte." },
  { title: "Le colis arrive", text: "En France, avec la carte de votre message si vous l'avez ajoutée." },
]

const faq = [
  { q: "Puis-je retourner un article personnalisé ?", a: "Un article brodé selon vos indications ne peut pas faire l'objet d'une rétractation (article L221-28, 3° du Code de la consommation). En revanche, s'il arrive abîmé ou avec une erreur de notre part, nous le remplaçons : c'est la garantie légale de conformité. Les articles non personnalisés, comme les lingettes, restent rétractables sous 14 jours." },
  { q: "Quels prénoms peut-on faire broder ?", a: "De 2 à 18 caractères : lettres, accents français, un tiret ou un espace simple pour les prénoms composés (Jean-Baptiste, Anne Sophie). Les chiffres et les emojis ne se brodent pas." },
  { q: "L'aperçu est-il exactement le rendu final ?", a: "C'est une simulation : elle montre le prénom, le motif et le style choisis. L'atelier ajuste la taille et la position pour la broderie." },
  { q: "Y a-t-il des cordons ?", a: "Non. La cape n'a pas de cordon coulissant et le pochon ferme par une glissière : pas de lien qui puisse serrer le cou d'un jeune enfant." },
]

export async function DouceurHome() {
  const products = await listProducts()
  const cards = products.map(toCard)
  const duo = products.find((p) => p.handle.includes("coffret")) ?? products[0]
  const delivery = longestDelivery(products.map((p) => p.metadata))
  const rayon = Object.keys(GENRES)[0]
  return (
    <>
      <NameHero productHref={duo ? productPath(duo) : `/${rayon}`} price={duo ? eur(minPrice(duo)) : null} />

      <section aria-labelledby="coffret" className="mt-20 grid items-center gap-10 md:grid-cols-2">
        <CraftArt kind="duo" color="Beige Sable" name="Éléa" motif="etoile" font="classique" className="w-full max-w-[460px]" label="La cape de bain et le pochon, brodés au prénom Éléa" />
        <div>
          <h2 id="coffret" className="text-3xl">Dans le coffret</h2>
          <dl className="mt-6 space-y-5">
            <div><dt className="font-medium">La cape de bain à capuche</dt>
              <dd className="mt-1 text-muted">Pour sortir du bain bien enveloppé. Le prénom est brodé sur la capuche, avec le motif choisi.</dd></div>
            <div><dt className="font-medium">Le pochon assorti</dt>
              <dd className="mt-1 text-muted">Pour la crèche, la nounou ou le doudou, brodé au même prénom. Fermeture à glissière, sans cordon.</dd></div>
          </dl>
          <p className="mt-6 text-sm text-muted">Fabrication et livraison : {delivery} jours ouvrés. Livraison offerte dès {eur(FREE_SHIPPING_THRESHOLD)}.</p>
        </div>
      </section>

      <section aria-labelledby="etapes" className="mt-20">
        <h2 id="etapes" className="text-3xl">De votre saisie à la broderie</h2>
        <ol className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title}>
              <span className="font-display text-4xl text-muted" aria-hidden="true">{i + 1}</span>
              <h3 className="mt-2 text-lg">{s.title}</h3>
              <p className="mt-1 text-muted">{s.text}</p>
            </li>))}
        </ol>
      </section>

      <section aria-labelledby="articles" className="mt-20">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="articles" className="text-3xl">Les articles</h2>
          <Link href={`/${rayon}`} className="link text-sm">Tout voir</Link>
        </div>
        <ul className="gallery mt-6 grid-cols-2 lg:grid-cols-4">{cards.map((c, i) => <li key={c.id}><ProductCard c={c} priority={i < 2} /></li>)}</ul>
      </section>

      <section aria-labelledby="faq" className="mt-20 max-w-3xl">
        <h2 id="faq" className="text-3xl">Questions fréquentes</h2>
        <div className="mt-6 divide-y divide-line border-y border-line">
          {faq.map((f) => (
            <details key={f.q} className="py-4">
              <summary className="cursor-pointer text-lg">{f.q}</summary>
              <p className="mt-2 text-muted">{f.a}</p>
            </details>))}
        </div>
      </section>
    </>
  )
}

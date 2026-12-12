"use client"

import Link from "next/link"
import { useId, useState } from "react"
import { NAME_MAX, embroiderable, fabricOf, nameError } from "@/lib/personalization"
import { CraftArt } from "./craft-art"

const COLORS = [["Vert Sauge", "Sauge"], ["Beige Sable", "Sable"], ["Vieux Rose", "Rose"], ["Bleu Orage", "Orage"]] as const

// Héros de l'accueil : le visiteur écrit un prénom et le regarde se broder sur la cape, dans un cadre en arche ;
// le bouton ouvre la fiche avec ce prénom déjà saisi (paramètre ?prenom=, relu par la fiche produit).
export function NameHero({ productHref, price }: { productHref: string; price: string | null }) {
  const id = useId()
  const [name, setName] = useState("")
  const [color, setColor] = useState<string>(COLORS[0][0])
  const typed = name.normalize("NFC").trim()
  const shown = embroiderable(name)
  const valid = typed && !nameError(typed)
  const href = valid ? `${productHref}?prenom=${encodeURIComponent(typed)}` : productHref
  return (
    <section className="-mt-8 mx-[calc(50%-50vw)] overflow-hidden">
      <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-4 pb-16 pt-12 md:grid-cols-[1.05fr_1fr] md:gap-16 md:pb-24 md:pt-20">
        <div>
          <h1 className="text-[2.8rem] leading-[1.04] md:text-[4.3rem]">Le premier cadeau qui porte son prénom.</h1>
          <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-muted">
            Une cape de bain toute douce et son pochon assorti, brodés à son prénom. Le cadeau de naissance que l'on offre avec fierté, et que l'on garde longtemps après le dernier bain.
          </p>
          <div className="mt-10 max-w-md">
            <label htmlFor={`${id}-n`} className="label">Écrivez son prénom</label>
            <input id={`${id}-n`} className="field h-14 rounded-full px-6 text-lg" value={name} maxLength={NAME_MAX + 4} autoComplete="off" autoCapitalize="words" spellCheck={false}
              placeholder="Léo, Inès, Jean-Baptiste…" onChange={(e) => setName(e.target.value)} />
            <p className="mt-2 text-sm text-muted">Il se brode aussitôt sur la cape.</p>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Link href={href} className="btn-primary h-14 px-8 text-base">Créer son coffret</Link>
              {price && <span className="text-muted">{price}, la cape et son pochon brodés</span>}
            </div>
          </div>
        </div>
        {/* Sur mobile, la cape vient d'abord : on voit le cadeau avant d'écrire le prénom */}
        <div className="order-first md:order-none">
          <div className="arch mx-auto max-w-[480px] px-6 pb-4 pt-12 md:pt-16 transition-colors duration-500" style={{ background: `color-mix(in srgb, ${fabricOf(color).fabric} 38%, var(--color-paper))` }}>
            <CraftArt kind="duo" color={color} name={shown || "Léo"} motif="ourson" font="douce" className="w-full"
              label={`Aperçu : ${shown || "Léo"} brodé sur la cape et le pochon, coloris ${color}`} />
          </div>
          <div className="mt-5 flex flex-wrap justify-center gap-2" role="group" aria-label="Coloris de l'aperçu">
            {COLORS.map(([c, short]) => (
              <button key={c} type="button" aria-pressed={c === color} aria-label={c} onClick={() => setColor(c)}
                className={`inline-flex h-11 items-center gap-2 rounded-full border px-1.5 text-sm transition-colors sm:pr-4 ${c === color ? "border-ink bg-white" : "border-transparent hover:border-line"}`}>
                <span aria-hidden="true" className="h-8 w-8 rounded-full border border-black/10" style={{ background: fabricOf(c).fabric }} /><span aria-hidden="true" className="hidden sm:inline">{short}</span>
              </button>))}
          </div>
        </div>
      </div>
    </section>
  )
}

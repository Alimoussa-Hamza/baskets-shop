"use client"

import Link from "next/link"
import { useId, useState } from "react"
import { NAME_MAX, embroiderable, fabricOf, nameError } from "@/lib/personalization"
import { CraftArt } from "./craft-art"

const COLORS = ["Vert Sauge", "Beige Sable", "Vieux Rose", "Bleu Orage"]

// Héros de l'accueil : le visiteur écrit un prénom et le voit brodé sur la cape ; le bouton ouvre la fiche
// avec ce prénom déjà saisi (paramètre ?prenom=, relu par la fiche produit).
export function NameHero({ productHref, price }: { productHref: string; price: string | null }) {
  const id = useId()
  const [name, setName] = useState("")
  const [color, setColor] = useState(COLORS[0])
  const typed = name.normalize("NFC").trim()
  const shown = embroiderable(name)
  const valid = typed && !nameError(typed)
  const href = valid ? `${productHref}?prenom=${encodeURIComponent(typed)}` : productHref
  return (
    <section className="-mt-8 mx-[calc(50%-50vw)] overflow-hidden" style={{ background: `color-mix(in srgb, ${fabricOf(color).fabric} 30%, var(--color-paper))` }}>
      <div className="mx-auto grid max-w-[1200px] items-center gap-8 px-4 py-12 md:grid-cols-[1fr_1.05fr] md:py-16">
        <div>
          <h1 className="text-[2.6rem] leading-[1.1] md:text-[3.6rem]">Son prénom, brodé sur sa cape de bain.</h1>
          <p className="mt-5 max-w-md text-lg text-muted">Une cape à capuche et un pochon de crèche assortis, brodés au prénom de l'enfant et fabriqués à la commande.</p>
          <div className="mt-8 max-w-md">
            <label htmlFor={`${id}-n`} className="label">Essayez avec un prénom</label>
            <input id={`${id}-n`} className="field text-lg" value={name} maxLength={NAME_MAX + 4} autoComplete="off" autoCapitalize="words" spellCheck={false}
              placeholder="Léo" onChange={(e) => setName(e.target.value)} />
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Link href={href} className="btn-primary">Personnaliser le coffret</Link>
              {price && <span className="text-sm text-muted">{price}, cape et pochon</span>}
            </div>
          </div>
        </div>
        <div>
          <CraftArt kind="duo" color={color} name={shown || "Léo"} motif="ourson" font="douce" className="mx-auto w-full max-w-[520px]"
            label={`Aperçu : ${shown || "Léo"} brodé sur la cape et le pochon, coloris ${color}`} />
          <div className="mt-2 flex justify-center gap-3" role="group" aria-label="Coloris de l'aperçu">
            {COLORS.map((c) => (
              <button key={c} type="button" aria-pressed={c === color} aria-label={c} title={c} onClick={() => setColor(c)}
                className={`h-11 w-11 rounded-full border-2 p-1 ${c === color ? "border-ink" : "border-transparent"}`}>
                <span className="block h-full w-full rounded-full border border-black/10" style={{ background: fabricOf(c).fabric }} />
              </button>))}
          </div>
        </div>
      </div>
    </section>
  )
}

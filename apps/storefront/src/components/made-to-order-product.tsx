"use client"

import { useEffect, useId, useState, useTransition, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { addPersonalizedToCart, addToCart } from "@/lib/cart-actions"
import { eur } from "@/lib/catalog"
import { FONTS, MOTIFS, NAME_MAX, NOTE_MAX, embroiderable, fabricOf, nameError, noteError, type PersonalizationConfig } from "@/lib/personalization"
import { CraftArt, artKindOf } from "./craft-art"
import { CART_CHANGED } from "./cart-link"

export type MadeVariant = { id: string; color: string; price: number }

// Fiche d'un article fabriqué à la commande : aperçu (gauche) et choix (droite) partagent le même état.
// Sans configuration de personnalisation (ex. lingettes), seul le coloris se choisit.
export function MadeToOrderProduct({ title, subtitle, handle, variants, config, delivery, freeShippingFrom, children }: {
  title: string; subtitle?: string | null; handle: string; variants: MadeVariant[]; config: PersonalizationConfig | null
  delivery: string; freeShippingFrom: number; children?: ReactNode
}) {
  const router = useRouter()
  const ids = useId()
  const [pending, start] = useTransition()
  const [color, setColor] = useState(variants[0]?.color ?? "")
  const [name, setName] = useState("")
  const [motif, setMotif] = useState(config?.motifs[0] ?? "")
  const [font, setFont] = useState(config?.fonts[0] ?? "")
  const [note, setNote] = useState("")
  const [agreed, setAgreed] = useState(false)
  const [touched, setTouched] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Prénom saisi sur l'accueil (?prenom=) : repris, jamais validé à la place du client (case toujours décochée)
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("prenom")
    if (p && config?.name === "required") setName(p.slice(0, NAME_MAX + 4))
  }, [config?.name])

  const variant = variants.find((v) => v.color === color) ?? variants[0]
  const wantsName = config?.name === "required"
  const trimmed = name.normalize("NFC").trim()
  const preview = embroiderable(name)
  const nameMsg = wantsName ? nameError(name) : null
  const noteMsg = config && config.gift_note !== "none" ? noteError(note, config.gift_note === "required") : null
  const kind = artKindOf(handle)
  const multiColor = variants.length > 1

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setTouched(true)
    setError(null)
    if (!variant) return
    if (config && (nameMsg || noteMsg)) return setError(nameMsg ?? noteMsg)
    if (config && !agreed) return setError(wantsName ? "Cochez la case pour confirmer l'orthographe du prénom." : "Cochez la case pour confirmer votre personnalisation.")
    start(async () => {
      const r = config
        ? await addPersonalizedToCart(variant.id, {
            ...(wantsName ? { child_first_name: trimmed } : {}),
            ...(config.motifs.length ? { motif } : {}),
            ...(config.fonts.length ? { font_style: font } : {}),
            ...(config.gift_note !== "none" && note.trim() ? { gift_note: note.trim() } : {}),
          })
        : await addToCart(variant.id, 1)
      if (!r.ok) return setError(r.error)
      dispatchEvent(new Event(CART_CHANGED))
      router.push("/panier")
    })
  }

  const chip = (on: boolean) => `min-h-11 rounded-full border px-4 text-sm transition-colors ${on ? "border-ink bg-ink text-paper" : "border-line bg-white hover:border-ink"}`

  return (
    <div className="mt-6 grid gap-10 md:grid-cols-[1fr_360px] lg:grid-cols-[1fr_440px]">
      <figure className="md:sticky md:top-24 md:self-start">
        <div className="overflow-hidden rounded-[28px]" style={{ background: `color-mix(in srgb, ${fabricOf(color).fabric} 28%, var(--color-paper))` }}>
          <CraftArt kind={kind} color={color} name={wantsName ? preview || "Prénom" : ""} motif={motif} font={font}
            className="mx-auto w-full max-w-[560px]" label={wantsName ? `Aperçu : ${preview || "prénom"} brodé${motif && motif !== "prenom-seul" ? `, motif ${MOTIFS[motif]}` : ""}, coloris ${color}` : title} />
        </div>
        {config && <figcaption className="mt-3 text-sm text-muted">Simulation indicative : notre atelier ajuste la taille et la position de la broderie.</figcaption>}
      </figure>

      <div>
        {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
        <h1 className="mt-1 text-[2rem] leading-tight">{title}</h1>
        <p className="mt-3 text-2xl">{variant ? eur(variant.price) : ""}</p>
        {variant && variant.price < freeShippingFrom && <p className="mt-1 text-sm text-muted">Livraison offerte dès {eur(freeShippingFrom)} d'achat.</p>}

        <form onSubmit={submit} noValidate className="mt-6 space-y-6">
          {multiColor && (
            <fieldset>
              <legend className="text-sm">Coloris : <span className="font-medium">{color}</span></legend>
              <div className="mt-2 flex flex-wrap gap-3">
                {variants.map((v) => (
                  <button key={v.id} type="button" aria-pressed={v.color === color} aria-label={v.color} title={v.color} onClick={() => setColor(v.color)}
                    className={`h-12 w-12 rounded-full border-2 p-1 ${v.color === color ? "border-ink" : "border-transparent"}`}>
                    <span className="block h-full w-full rounded-full border border-black/10" style={{ background: fabricOf(v.color).fabric }} />
                  </button>))}
              </div>
            </fieldset>)}

          {wantsName && (
            <div>
              <div className="flex items-baseline justify-between">
                <label htmlFor={`${ids}-name`} className="label">Prénom à broder</label>
                <span className="text-xs text-muted" aria-hidden="true">{[...trimmed].length}/{NAME_MAX}</span>
              </div>
              <input id={`${ids}-name`} className="field text-lg" value={name} maxLength={NAME_MAX + 4} autoComplete="off" autoCapitalize="words" spellCheck={false}
                onChange={(e) => { setName(e.target.value); setAgreed(false) }} onBlur={() => setTouched(true)}
                aria-invalid={touched && !!nameMsg} aria-describedby={`${ids}-name-help`} placeholder="Ex. Léo, Éléa, Jean-Baptiste" />
              <p id={`${ids}-name-help`} className={`mt-1 text-sm ${touched && nameMsg ? "text-danger" : "text-muted"}`}>
                {touched && nameMsg ? nameMsg : "Brodé tel que vous l'écrivez : majuscules, accents et traits d'union compris."}
              </p>
            </div>)}

          {config && config.motifs.length > 0 && (
            <fieldset>
              <legend className="text-sm">Motif : <span className="font-medium">{MOTIFS[motif]}</span></legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {config.motifs.map((m) => <button key={m} type="button" aria-pressed={m === motif} onClick={() => setMotif(m)} className={chip(m === motif)}>{MOTIFS[m]}</button>)}
              </div>
            </fieldset>)}

          {config && config.fonts.length > 0 && (
            <fieldset>
              <legend className="text-sm">Écriture : <span className="font-medium">{FONTS[font]}</span></legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {config.fonts.map((f) => (
                  <button key={f} type="button" aria-pressed={f === font} onClick={() => setFont(f)} className={chip(f === font)}
                    style={{ fontFamily: f === "douce" ? "Pacifico, cursive" : "'Young Serif', serif" }}>
                    {trimmed && !nameMsg ? trimmed : FONTS[f]}<span className="sr-only"> ({FONTS[f]})</span>
                  </button>))}
              </div>
            </fieldset>)}

          {config && config.gift_note !== "none" && (
            <div>
              <div className="flex items-baseline justify-between">
                <label htmlFor={`${ids}-note`} className="label">{config.gift_note === "required" ? "Votre message" : "Message pour la carte (facultatif)"}</label>
                <span className="text-xs text-muted" aria-hidden="true">{[...note.trim()].length}/{NOTE_MAX}</span>
              </div>
              <textarea id={`${ids}-note`} className="field h-24 py-3" value={note} maxLength={NOTE_MAX + 20} onChange={(e) => setNote(e.target.value)}
                aria-invalid={touched && !!noteMsg} aria-describedby={`${ids}-note-help`} />
              <p id={`${ids}-note-help`} className={`mt-1 text-sm ${touched && noteMsg ? "text-danger" : "text-muted"}`}>
                {touched && noteMsg ? noteMsg : "Imprimé sur une carte glissée dans le colis, sans emoji."}
              </p>
            </div>)}

          {config && (
            <label className="flex gap-3 rounded-[14px] border border-line bg-white p-4 text-sm">
              <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-ink)]" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
              <span>
                {wantsName
                  ? <>J'ai vérifié l'orthographe du prénom{trimmed && !nameMsg ? <> « <strong>{trimmed}</strong> »</> : ""}, accents et traits d'union compris. </>
                  : <>J'ai vérifié mon message. </>}
                Cet article est fabriqué selon mes indications : il ne peut pas faire l'objet d'une rétractation (article L221-28, 3° du Code de la consommation). Un défaut ou une erreur de l'atelier reste couvert par la garantie légale.
              </span>
            </label>)}

          {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
          <button type="submit" disabled={pending} className="btn-primary w-full">{pending ? "Ajout…" : "Ajouter au panier"}</button>
          <p className="text-sm text-muted">Fabrication et livraison : {delivery} jours ouvrés{config ? ", à partir de la commande" : ""}.</p>
        </form>

        {children}
      </div>
    </div>
  )
}

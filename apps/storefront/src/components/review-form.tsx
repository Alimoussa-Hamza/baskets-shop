"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { BACKEND_URL, PUBLISHABLE_KEY } from "@/lib/site"

type Item = { product_id: string; title: string; handle: string | null; reviewed: boolean }
type Invitation = { order_display_id: number; author: string; items: Item[] }
const LABELS = ["", "Décevant", "Moyen", "Bien", "Très bien", "Parfait"]

async function post<T>(path: string, body: unknown): Promise<{ status: number; json: T & { message?: string } }> {
  const r = await fetch(`${BACKEND_URL}${path}`, { method: "POST", headers: { "content-type": "application/json", "x-publishable-api-key": PUBLISHABLE_KEY }, body: JSON.stringify(body) })
  return { status: r.status, json: await r.json().catch(() => ({})) }
}

function StarInput({ value, onChange, name }: { value: number; onChange: (n: number) => void; name: string }) {
  return (
    <fieldset>
      <legend className="label">Votre note</legend>
      <div className="mt-1 flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer has-[:focus-visible]:rounded has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent">
            <input type="radio" name={name} value={n} checked={value === n} onChange={() => onChange(n)} className="sr-only" aria-label={`${n} sur 5 : ${LABELS[n]}`} />
            <span aria-hidden="true" className={`block px-0.5 text-[2rem] leading-none ${n <= value ? "text-[var(--color-terre)]" : "text-line"}`}>★</span>
          </label>))}
        <span className="ml-2 text-sm text-muted" aria-hidden="true">{LABELS[value]}</span>
      </div>
    </fieldset>
  )
}

function OneReview({ token, item, author }: { token: string; item: Item; author: string }) {
  const [rating, setRating] = useState(0)
  const [title, setTitle] = useState("")
  const [body, setBody] = useState("")
  const [name, setName] = useState(author)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(item.reviewed)

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(null)
    if (!rating) return setError("Choisissez une note de 1 à 5 étoiles.")
    if (body.trim().length < 10) return setError("Votre avis doit faire au moins 10 caractères.")
    if (name.trim().length < 2) return setError("Indiquez le nom affiché avec votre avis.")
    setBusy(true)
    try {
      const r = await post("/store/reviews", { token, product_id: item.product_id, rating, title: title.trim() || null, body, author_name: name })
      if (r.status === 201 || r.status === 409) setDone(true)
      else setError(r.status === 429 ? "Trop d'envois à la suite. Réessayez dans une minute." : r.json.message ?? "L'avis n'a pas pu être envoyé. Réessayez dans un instant.")
    } catch { setError("Le service ne répond pas. Réessayez dans un instant.") } finally { setBusy(false) }
  }

  const id = item.product_id
  return (
    <section aria-labelledby={`t-${id}`} className="card p-6 md:p-8">
      <h2 id={`t-${id}`} className="font-display text-2xl">{item.title}</h2>
      {done ? (
        <p role="status" className="mt-3">Merci ! Votre avis est bien reçu. Il sera publié après relecture, en général sous 2 jours ouvrés.</p>
      ) : (
        <form onSubmit={submit} noValidate className="mt-5 space-y-5">
          <StarInput value={rating} onChange={setRating} name={`note-${id}`} />
          <div>
            <label htmlFor={`titre-${id}`} className="label">Titre (facultatif)</label>
            <input id={`titre-${id}`} className="field" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <div className="flex items-baseline justify-between"><label htmlFor={`avis-${id}`} className="label">Votre avis</label><span className="text-xs text-muted" aria-hidden="true">{body.length}/1000</span></div>
            <textarea id={`avis-${id}`} className="field h-auto min-h-32 py-3 leading-relaxed" maxLength={1000} value={body} onChange={(e) => setBody(e.target.value)}
              placeholder="La broderie, la qualité, l'effet du cadeau…" />
          </div>
          <div className="max-w-xs">
            <label htmlFor={`nom-${id}`} className="label">Nom affiché</label>
            <input id={`nom-${id}`} className="field" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} aria-describedby={`nom-aide-${id}`} />
            <p id={`nom-aide-${id}`} className="mt-1 text-sm text-muted">Prénom et initiale suffisent.</p>
          </div>
          {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
          <button type="submit" className="btn-primary" disabled={busy}>{busy ? "Envoi…" : "Publier mon avis"}</button>
        </form>)}
    </section>
  )
}

export function ReviewForm({ token }: { token: string }) {
  const [inv, setInv] = useState<Invitation | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    if (!token) { setError("Ce lien est incomplet. Ouvrez-le directement depuis l'e-mail reçu."); return }
    post<Invitation>("/store/review-invitation", { token })
      .then((r) => (r.status === 200 ? setInv(r.json) : setError("Ce lien n'est plus valable : il a expiré (90 jours) ou il est incomplet. Ouvrez-le directement depuis l'e-mail reçu.")))
      .catch(() => setError("Le service ne répond pas. Réessayez dans un instant."))
  }, [token])

  if (error) return <p role="alert" className="card p-6">{error} <Link href="/contact" className="link">Nous écrire</Link></p>
  if (!inv) return <p className="text-muted">Chargement…</p>
  return (
    <div className="space-y-6">
      <p className="text-muted">Commande n° {inv.order_display_id}. Un avis par article ; il sera relu avant publication, avec la mention « Achat vérifié ».</p>
      {inv.items.map((i) => <OneReview key={i.product_id} token={token} item={i} author={inv.author} />)}
      <p className="text-sm text-muted">Votre avis est publié avec le nom affiché et la date, jamais avec votre e-mail. <Link href="/avis-clients" className="link">Comment nous contrôlons les avis</Link></p>
    </div>
  )
}

"use client"

import Link from "next/link"
import { useState } from "react"
import { BACKEND_URL, PUBLISHABLE_KEY } from "@/lib/site"
import { DEFAULT_DELIVERY, eur } from "@/lib/catalog"

type Step = { key: "received" | "embroidery" | "shipped" | "delivered"; label: string; done: boolean; date: string | null }
type Shipment = { carrier: string | null; tracking_number: string; tracking_url: string | null }
type Item = { title: string; variant: string | null; quantity: number; personalization: string | null; delivery_days: string | null }
export type OrderStatus = {
  order_display_id: number; created_at: string; total: number
  items: Item[]; state: Step["key"] | "canceled"; steps: Step[]; partial: boolean; shipments: Shipment[]
}

// Ce que chaque étape veut dire pour le client, affiché sous l'étape en cours
const NOW: Record<OrderStatus["state"], string> = {
  received: "Votre paiement est validé. Votre commande part très vite chez notre atelier de broderie.",
  embroidery: "L'atelier brode son prénom, lettre par lettre, d'après votre saisie.",
  shipped: "Votre colis est en route. Suivez-le avec le numéro ci-dessous.",
  delivered: "Votre colis est arrivé. Nous espérons qu'il fera un heureux.",
  canceled: "Cette commande a été annulée. Si vous avez été débité, le remboursement est en cours.",
}

const day = (iso: string) => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" }).format(new Date(iso))
const longDay = (d: Date) => new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" }).format(d)

// Jours fériés en France métropolitaine : dates fixes + lundi de Pâques, Ascension, lundi de Pentecôte
function easter(y: number): Date { // algorithme de Meeus/Jones/Butcher
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451)
  return new Date(y, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1)
}
const key = (d: Date) => `${d.getMonth() + 1}-${d.getDate()}`
export function isHoliday(d: Date): boolean {
  if (["1-1", "5-1", "5-8", "7-14", "8-15", "11-1", "11-11", "12-25"].includes(key(d))) return true
  const e = easter(d.getFullYear())
  return [1, 39, 50].some((n) => { const x = new Date(e); x.setDate(e.getDate() + n); return key(x) === key(d) })
}

// Ajoute n jours ouvrés : ni samedi, ni dimanche, ni jour férié (estimation, sans aléa transporteur)
export function addBusinessDays(from: Date, n: number): Date {
  const d = new Date(from)
  while (n > 0) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6 && !isHoliday(d)) n-- }
  return d
}
const range = (s: string) => (s.match(/\d+/g) ?? []).map(Number)

function estimate(o: OrderStatus): string | null {
  if (o.state !== "received" && o.state !== "embroidery") return null
  const days = o.items.map((i) => range(i.delivery_days ?? DEFAULT_DELIVERY)).filter((r) => r.length)
  if (!days.length) return null
  const min = Math.max(...days.map((r) => r[0])), max = Math.max(...days.map((r) => r[r.length - 1]))
  const start = new Date(o.created_at)
  const a = addBusinessDays(start, min), b = addBusinessDays(start, max)
  return min === max ? `le ${longDay(b)}` : `entre le ${longDay(a)} et le ${longDay(b)}`
}

// Facture : envoyée à l'e-mail de la commande (elle contient nom et adresse : jamais affichée ici)
function InvoiceRequest({ orderNo, email }: { orderNo: number; email: string }) {
  const [state, setState] = useState<"idle" | "busy" | "sent" | "error">("idle")
  const [msg, setMsg] = useState("")
  async function send() {
    setState("busy")
    try {
      const r = await fetch(`${BACKEND_URL}/store/order-invoice`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-publishable-api-key": PUBLISHABLE_KEY },
        body: JSON.stringify({ order_display_id: orderNo, email }),
      })
      if (r.status === 429) throw new Error("Vous avez déjà demandé votre facture plusieurs fois. Réessayez dans une minute.")
      if (!r.ok) throw new Error("La facture n'a pas pu partir. Réessayez dans un instant.")
      setState("sent")
    } catch (e) { setMsg(e instanceof TypeError ? "Le service ne répond pas. Réessayez dans un instant." : (e as Error).message); setState("error") }
  }
  if (state === "sent") return <p role="status" className="text-sm">Facture envoyée à l'adresse de la commande. Pensez à regarder vos courriers indésirables.</p>
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className="btn-secondary" onClick={send} disabled={state === "busy"}>{state === "busy" ? "Envoi…" : "Recevoir ma facture par e-mail"}</button>
      {state === "error" && <p role="alert" className="text-sm text-danger">{msg}</p>}
    </div>
  )
}

export function OrderTracking({ initialOrder = "" }: { initialOrder?: string }) {
  const [orderNo, setOrderNo] = useState(initialOrder)
  const [email, setEmail] = useState("")
  const [order, setOrder] = useState<OrderStatus | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(null)
    try {
      const r = await fetch(`${BACKEND_URL}/store/order-status`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-publishable-api-key": PUBLISHABLE_KEY },
        body: JSON.stringify({ order_display_id: Number(orderNo), email: email.trim() }),
      })
      if (r.status === 429) throw new Error("Trop de tentatives. Réessayez dans une minute.")
      if (!r.ok) throw new Error("Aucune commande ne correspond à ce numéro et à cet e-mail. Vérifiez l'e-mail de confirmation : le numéro y figure, et l'adresse est celle qui l'a reçu.")
      setOrder(await r.json())
    } catch (err) {
      setError(err instanceof TypeError ? "Le service ne répond pas. Réessayez dans un instant." : (err as Error).message)
    } finally { setBusy(false) }
  }

  if (order) {
    const when = estimate(order)
    const canceled = order.state === "canceled"
    return (
      <div className="space-y-8">
        <div className="card p-6 md:p-8" role="status" aria-live="polite">
          <p className="text-sm text-muted">Commande n° {order.order_display_id} du {day(order.created_at)}</p>
          <h2 className="mt-1 font-display text-3xl">{canceled ? "Commande annulée" : order.partial ? "Expédiée en partie" : order.steps.find((s) => s.key === order.state)!.label}</h2>
          <p className="mt-2 max-w-prose text-muted">{order.partial ? "Une partie de vos articles est en route ; le reste suit dès qu'il est brodé." : NOW[order.state]}</p>
          {when && <p className="mt-4">Arrivée estimée <strong>{when}</strong>.</p>}

          {!canceled && (
            <ol className="mt-8 grid gap-0 sm:grid-cols-4" aria-label="Étapes de la commande">
              {order.steps.map((s, i) => {
                const current = s.key === order.state
                return (
                  <li key={s.key} className="relative flex gap-4 pb-6 sm:flex-col sm:gap-3 sm:pb-0 sm:pr-4" aria-current={current ? "step" : undefined}>
                    {i < order.steps.length - 1 && (
                      <span aria-hidden="true" className={`absolute left-[11px] top-7 h-[calc(100%-1.75rem)] w-0.5 sm:left-7 sm:top-[11px] sm:h-0.5 sm:w-[calc(100%-1.75rem)] ${order.steps[i + 1].done ? "bg-accent" : "bg-line"}`} />)}
                    <span aria-hidden="true" className={`relative z-10 grid size-6 shrink-0 place-items-center rounded-full border-2 text-[11px] ${s.done ? "border-accent bg-accent text-white" : "border-line bg-white"} ${current ? "ring-4 ring-accent/20" : ""}`}>{s.done ? "✓" : ""}</span>
                    <span>
                      <span className={`block ${current ? "font-semibold" : s.done ? "" : "text-muted"}`}>{s.label}<span className="sr-only">{s.done ? " : fait" : " : à venir"}</span></span>
                      {s.date && <span className="block text-sm text-muted">{day(s.date)}</span>}
                    </span>
                  </li>)
              })}
            </ol>)}

          {order.shipments.length > 0 && (
            <div className="mt-8 border-t border-line pt-6">
              <h3 className="font-display text-xl">{order.shipments.length > 1 ? "Vos colis" : "Votre colis"}</h3>
              <ul className="mt-3 space-y-2">
                {order.shipments.map((s) => (
                  <li key={s.tracking_number}>
                    {s.carrier ? `${s.carrier} : ` : "N° de suivi : "}<strong className="break-all">{s.tracking_number}</strong>
                    {s.tracking_url && <> · <a href={s.tracking_url} target="_blank" rel="noopener noreferrer" className="link">Suivre chez le transporteur<span className="sr-only"> (nouvel onglet)</span></a></>}
                  </li>))}
              </ul>
            </div>)}
        </div>

        <div>
          <h2 className="font-display text-2xl">Dans votre commande</h2>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {order.items.map((i, k) => (
              <li key={k} className="py-4">
                <p>{i.quantity > 1 ? `${i.quantity} × ` : ""}{i.title}{i.variant && i.variant !== "Unique" ? ` (${i.variant})` : ""}</p>
                {i.personalization && <p className="mt-1 text-sm text-muted">{i.personalization}</p>}
              </li>))}
          </ul>
          <p className="mt-3 flex justify-between font-semibold"><span>Total payé</span><span>{eur(order.total)}</span></p>
        </div>

        <p className="text-sm text-muted">
          Une question sur cette commande ? <Link href={`/contact?sujet=commande&commande=${order.order_display_id}`} className="link">Écrivez-nous</Link>.{" "}
          <Link href="/retractation" className="link">Renoncer au contrat</Link> (articles non personnalisés).
        </p>
        <div className="flex flex-wrap items-start gap-3">
          {!canceled && <InvoiceRequest orderNo={order.order_display_id} email={email.trim()} />}
          <button type="button" className="link text-sm sm:mt-3" onClick={() => { setOrder(null); setEmail("") }}>Suivre une autre commande</button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="card space-y-5 p-6 md:p-8" noValidate={false}>
      <div>
        <label htmlFor="suivi-n" className="label">Numéro de commande</label>
        <input id="suivi-n" className="field" inputMode="numeric" pattern="[0-9]*" autoComplete="off" required value={orderNo}
          onChange={(e) => setOrderNo(e.target.value.replace(/\D/g, ""))} aria-describedby="suivi-n-aide" />
        <p id="suivi-n-aide" className="mt-1 text-sm text-muted">Il figure dans l'e-mail de confirmation, par exemple 248.</p>
      </div>
      <div>
        <label htmlFor="suivi-e" className="label">E-mail utilisé pour la commande</label>
        <input id="suivi-e" className="field" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      {error && <p role="alert" className="text-sm text-accent">{error}</p>}
      <button type="submit" className="btn-primary w-full sm:w-auto" disabled={busy}>{busy ? "Recherche…" : "Voir ma commande"}</button>
    </form>
  )
}

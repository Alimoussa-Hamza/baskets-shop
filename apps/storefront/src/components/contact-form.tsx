"use client"

import { useState } from "react"
import { BACKEND_URL, PUBLISHABLE_KEY } from "@/lib/site"
import { SUBJECTS, type Subject } from "@/lib/contact"


const MSG_MIN = 10, MSG_MAX = 2000
type Errors = Partial<Record<"name" | "email" | "message" | "order", string>>

function check(f: { name: string; email: string; message: string; order: string; subject: Subject }): Errors {
  const e: Errors = {}
  if (f.name.trim().length < 2) e.name = "Indiquez votre nom (2 caractères au moins)."
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = "Indiquez une adresse e-mail valide, pour que nous puissions vous répondre."
  if (f.message.trim().length < MSG_MIN) e.message = `Écrivez votre message (${MSG_MIN} caractères au moins).`
  if ((f.subject === "commande" || f.subject === "souci") && !f.order) e.order = "Indiquez le numéro de commande : il figure dans l'e-mail de confirmation."
  return e
}

export function ContactForm({ initialSubject = "avant_achat", initialOrder = "", replyDelay, fallbackEmail }: {
  initialSubject?: Subject; initialOrder?: string; replyDelay: string; fallbackEmail: string | null
}) {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [subject, setSubject] = useState<Subject>(initialSubject)
  const [order, setOrder] = useState(initialOrder)
  const [message, setMessage] = useState("")
  const [website, setWebsite] = useState("") // champ piège : invisible pour un humain
  const [errors, setErrors] = useState<Errors>({})
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState<string | null>(null)

  async function submit(ev: React.FormEvent) {
    ev.preventDefault(); setError(null)
    const e = check({ name, email, message, order, subject })
    setErrors(e)
    if (Object.keys(e).length) {
      document.getElementById(`contact-${Object.keys(e)[0]}`)?.focus()
      return
    }
    setBusy(true)
    try {
      const r = await fetch(`${BACKEND_URL}/store/contact`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-publishable-api-key": PUBLISHABLE_KEY },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), subject, order_display_id: order ? Number(order) : null, message: message.trim(), website }),
      })
      if (r.status === 429) throw new Error("Vous avez envoyé plusieurs messages à la suite. Réessayez dans une minute.")
      if (r.status === 400) throw new Error("Un champ n'est pas accepté. Vérifiez votre e-mail et la longueur du message.")
      if (!r.ok) throw new Error(fallbackEmail ? `Le message n'a pas pu partir. Écrivez-nous directement à ${fallbackEmail}.` : "Le message n'a pas pu partir. Réessayez dans un instant.")
      setSent(email.trim())
    } catch (err) {
      setError(err instanceof TypeError ? "Le service ne répond pas. Réessayez dans un instant." : (err as Error).message)
    } finally { setBusy(false) }
  }

  if (sent) {
    return (
      <div role="status" className="card p-6 md:p-8">
        <h2 className="font-display text-3xl">Message envoyé</h2>
        <p className="mt-3 max-w-prose text-muted">Merci. Nous vous répondons {replyDelay}, à l'adresse {sent}. Une copie de votre message vient de vous être envoyée.</p>
      </div>
    )
  }

  const fieldErr = (k: keyof Errors) => errors[k] && <p id={`contact-${k}-err`} className="mt-1 text-sm text-danger">{errors[k]}</p>
  const describedBy = (k: keyof Errors, extra?: string) => [errors[k] ? `contact-${k}-err` : null, extra].filter(Boolean).join(" ") || undefined

  return (
    <form onSubmit={submit} noValidate className="card space-y-5 p-6 md:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="label">Votre nom</label>
          <input id="contact-name" className="field" autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)}
            aria-invalid={!!errors.name} aria-describedby={describedBy("name")} />
          {fieldErr("name")}
        </div>
        <div>
          <label htmlFor="contact-email" className="label">Votre e-mail</label>
          <input id="contact-email" className="field" type="email" autoComplete="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)}
            aria-invalid={!!errors.email} aria-describedby={describedBy("email")} />
          {fieldErr("email")}
        </div>
      </div>

      <fieldset>
        <legend className="label">C'est à propos de</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {(Object.keys(SUBJECTS) as Subject[]).map((k) => (
            <label key={k} className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-[15px] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent ${subject === k ? "border-ink bg-ink text-white" : "border-line bg-white"}`}>
              <input type="radio" name="subject" value={k} checked={subject === k} onChange={() => setSubject(k)} className="sr-only" />{SUBJECTS[k]}
            </label>))}
        </div>
      </fieldset>

      {(subject === "commande" || subject === "souci" || order) && (
        <div className="max-w-xs">
          <label htmlFor="contact-order" className="label">Numéro de commande{subject === "commande" || subject === "souci" ? "" : " (facultatif)"}</label>
          <input id="contact-order" className="field" inputMode="numeric" autoComplete="off" maxLength={9} value={order}
            onChange={(e) => setOrder(e.target.value.replace(/\D/g, ""))} aria-invalid={!!errors.order} aria-describedby={describedBy("order")} />
          {fieldErr("order")}
        </div>)}

      <div>
        <div className="flex items-baseline justify-between">
          <label htmlFor="contact-message" className="label">Votre message</label>
          <span className="text-xs text-muted" aria-hidden="true">{message.length}/{MSG_MAX}</span>
        </div>
        <textarea id="contact-message" className="field h-auto min-h-40 py-3 leading-relaxed" maxLength={MSG_MAX} value={message}
          onChange={(e) => setMessage(e.target.value)} aria-invalid={!!errors.message} aria-describedby={describedBy("message")}
          placeholder={subject === "souci" ? "Dites-nous ce qui ne va pas ; une photo pourra vous être demandée en réponse." : undefined} />
        {fieldErr("message")}
      </div>

      {/* Champ piège : masqué aux humains et aux lecteurs d'écran, rempli par les robots */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="contact-website">Site web</label>
        <input id="contact-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>

      {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className="btn-primary" disabled={busy}>{busy ? "Envoi…" : "Envoyer le message"}</button>
        <p className="text-sm text-muted">Réponse {replyDelay}.</p>
      </div>
      <p className="text-xs text-muted">Votre nom, votre e-mail et votre message servent uniquement à vous répondre. Voir la <a href="/confidentialite" className="link">politique de confidentialité</a>.</p>
    </form>
  )
}

// Avis clients (SLZ-6). Fonctions pures : lien d'invitation signé, contrôle du texte, moyenne, motifs de refus.
import { createHmac, timingSafeEqual } from "node:crypto"

// ---------- Lien personnel d'invitation : commande + date, signés (HMAC-SHA256). Valable 90 jours.
export const INVITATION_DAYS = 90
const b64 = (s: string | Buffer) => Buffer.from(s).toString("base64url")
const sign = (payload: string, secret: string) => createHmac("sha256", secret).update(`review:${payload}`).digest("base64url")

export function reviewToken(orderId: string, secret: string, now = new Date()): string {
  const payload = `${b64(orderId)}.${Math.floor(now.getTime() / 1000).toString(36)}`
  return `${payload}.${sign(payload, secret)}`
}

export function readReviewToken(token: string, secret: string, now = new Date()): { orderId: string } | null {
  const parts = token.split(".")
  if (parts.length !== 3 || secret.length < 16) return null
  const [id, ts, sig] = parts
  const expected = Buffer.from(sign(`${id}.${ts}`, secret)), given = Buffer.from(sig)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null
  const issued = parseInt(ts, 36) * 1000
  if (!Number.isFinite(issued) || now.getTime() - issued > INVITATION_DAYS * 86_400_000 || issued > now.getTime() + 60_000) return null
  const orderId = Buffer.from(id, "base64url").toString()
  return /^order_[0-9A-Z]+$/.test(orderId) ? { orderId } : null
}

// ---------- Saisie
export const BODY_MIN = 10, BODY_MAX = 1000, TITLE_MAX = 80, AUTHOR_MAX = 40
const clean = (s: string) => s.replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, "").replace(/\n{3,}/g, "\n\n").trim()
export function checkReview(input: { rating: number; title?: string | null; body: string; author_name: string }):
  { ok: true; value: { rating: number; title: string | null; body: string; author_name: string } } | { ok: false; error: string } {
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) return { ok: false, error: "Choisissez une note de 1 à 5 étoiles." }
  const body = clean(input.body ?? ""), title = clean(input.title ?? ""), author = clean(input.author_name ?? "").replace(/\s+/g, " ")
  if (body.length < BODY_MIN) return { ok: false, error: `Votre avis doit faire au moins ${BODY_MIN} caractères.` }
  if (body.length > BODY_MAX) return { ok: false, error: `Votre avis doit faire au plus ${BODY_MAX} caractères.` }
  if (title.length > TITLE_MAX) return { ok: false, error: `Le titre doit faire au plus ${TITLE_MAX} caractères.` }
  if (author.length < 2 || author.length > AUTHOR_MAX) return { ok: false, error: "Indiquez le nom affiché avec votre avis (2 à 40 caractères)." }
  return { ok: true, value: { rating: input.rating, title: title || null, body, author_name: author } }
}

// Nom proposé par défaut : prénom et initiale du nom (« Sarah M. »), jamais le nom complet
export function suggestedAuthor(first?: string | null, last?: string | null): string {
  const f = (first ?? "").trim(), l = (last ?? "").trim()
  return f ? `${f}${l ? ` ${l[0].toUpperCase()}.` : ""}` : ""
}

// ---------- Affichage
export function ratingSummary(ratings: number[]): { average: number; count: number } | null {
  if (!ratings.length) return null
  return { average: Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10, count: ratings.length }
}

// ---------- Modération : motifs de refus autorisés (charte publiée). Jamais la note seule.
export const REJECTION_REASONS = {
  injurieux: "Propos injurieux, discriminatoires ou diffamatoires",
  hors_sujet: "Sans rapport avec le produit ou la commande",
  donnees_personnelles: "Contient des données personnelles (adresse, téléphone, nom d'un tiers)",
  publicite: "Publicité, lien ou démarchage",
  incomprehensible: "Texte incompréhensible",
} as const
export type RejectionReason = keyof typeof REJECTION_REASONS

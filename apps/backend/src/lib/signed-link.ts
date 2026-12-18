// Liens signés envoyés par e-mail (SLZ-7) : un objet (panier, adresse e-mail) et sa date, signés avec un usage
// précis (HMAC-SHA256). Un lien d'un usage ne sert jamais pour un autre ; il expire après `maxDays`.
import { createHmac, timingSafeEqual } from "node:crypto"

export type LinkPurpose = "cart-recovery" | "unsubscribe"
const sign = (purpose: LinkPurpose, payload: string, secret: string) => createHmac("sha256", secret).update(`${purpose}:${payload}`).digest("base64url")

export function signLink(purpose: LinkPurpose, value: string, secret: string, now = new Date()): string {
  const payload = `${Buffer.from(value).toString("base64url")}.${Math.floor(now.getTime() / 1000).toString(36)}`
  return `${payload}.${sign(purpose, payload, secret)}`
}

export function readLink(purpose: LinkPurpose, token: string, secret: string, maxDays: number, now = new Date()): string | null {
  const parts = token.split(".")
  if (parts.length !== 3 || secret.length < 16) return null
  const [v, ts, sig] = parts
  const expected = Buffer.from(sign(purpose, `${v}.${ts}`, secret)), given = Buffer.from(sig)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null
  const issued = parseInt(ts, 36) * 1000
  if (!Number.isFinite(issued) || now.getTime() - issued > maxDays * 86_400_000 || issued > now.getTime() + 60_000) return null
  return Buffer.from(v, "base64url").toString()
}

export const linkSecret = () => process.env.REVIEW_TOKEN_SECRET || process.env.COOKIE_SECRET || ""

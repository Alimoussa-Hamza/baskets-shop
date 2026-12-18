import { cookies } from "next/headers"
import { NextResponse } from "next/server"
import { CART_COOKIE } from "@/lib/cart-data"
import { BACKEND_URL, PUBLISHABLE_KEY } from "@/lib/site"

// Lien « Reprendre ma commande » du rappel de panier (SLZ-7) : rattache le panier à ce navigateur (sur un autre
// appareil aussi), personnalisations comprises, puis ouvre la page panier.
export async function GET(req: Request) {
  const url = new URL(req.url)
  const token = url.searchParams.get("c") ?? ""
  const to = (state: string) => NextResponse.redirect(new URL(`/panier?reprise=${state}`, url), 303)
  if (!token) return to("expiree")
  const r = await fetch(`${BACKEND_URL}/store/cart-recovery`, {
    method: "POST", cache: "no-store",
    headers: { "content-type": "application/json", "x-publishable-api-key": PUBLISHABLE_KEY },
    body: JSON.stringify({ token }),
  }).catch(() => null)
  if (r?.status === 410) return to("commandee")
  if (!r?.ok) return to("expiree")
  const { cart_id } = (await r.json()) as { cart_id: string }
  ;(await cookies()).set(CART_COOKIE, cart_id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 })
  return to("ok")
}

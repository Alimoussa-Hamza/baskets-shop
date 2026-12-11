import type { Browser, Locator, Page } from "@playwright/test"

// Outils communs aux suites de recette (cahier baskets, personnalisation Douceur d'Atelier) : curseur visible,
// frappe au clavier, lecture des e-mails (Mailpit) et appels à l'API admin.
export const MAILPIT = process.env.MAILPIT_URL ?? "http://localhost:8025"
export const BACKEND = process.env.BACKEND_URL ?? "http://localhost:9000"

// Curseur rouge qui suit la souris (la souris de Playwright est invisible) + bandeau du cas en cours ; survit aux navigations
export const OVERLAY = () => {
  const add = () => {
    if (document.getElementById("qa-cursor")) return
    const c = document.createElement("div"); c.id = "qa-cursor"
    c.style.cssText = "position:fixed;z-index:2147483647;width:24px;height:24px;margin:-12px 0 0 -12px;border-radius:50%;background:rgba(230,30,30,.55);border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.5);pointer-events:none;transition:transform .12s"
    const pos = JSON.parse(sessionStorage.getItem("qa-pos") ?? "[-40,-40]"); c.style.left = pos[0] + "px"; c.style.top = pos[1] + "px"
    const cap = document.createElement("div"); cap.id = "qa-caption"; cap.textContent = sessionStorage.getItem("qa-caption") ?? ""
    cap.style.cssText = "position:fixed;z-index:2147483646;left:8px;bottom:8px;padding:6px 10px;border-radius:6px;background:#111;color:#fff;font:600 13px system-ui;pointer-events:none;opacity:.9"
    document.documentElement.append(c, cap)
    addEventListener("mousemove", (e) => { c.style.left = e.clientX + "px"; c.style.top = e.clientY + "px"; sessionStorage.setItem("qa-pos", JSON.stringify([e.clientX, e.clientY])) }, true)
    addEventListener("mousedown", () => (c.style.transform = "scale(.55)"), true)
    addEventListener("mouseup", () => (c.style.transform = ""), true)
  }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", add); else add()
}

export async function caption(page: Page, text: string) {
  await page.evaluate((t) => { sessionStorage.setItem("qa-caption", t); const el = document.getElementById("qa-caption"); if (el) el.textContent = t }, text).catch(() => {})
}
/** Amène le curseur sur l'élément (trajectoire visible), puis clique. */
export async function click(page: Page, loc: Locator) {
  await loc.scrollIntoViewIfNeeded()
  const b = await loc.boundingBox()
  if (b) { await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 16 }); await page.waitForTimeout(120) }
  await loc.click()
}
export async function type(page: Page, loc: Locator, text: string) {
  await click(page, loc); await loc.fill(""); await page.keyboard.type(text, { delay: 30 })
}
export const euros = (s: string | null) => Number((s ?? "").replace(/[^\d,]/g, "").replace(",", "."))

export async function waitForMail(to: string, subject: RegExp): Promise<string> {
  for (let i = 0; i < 20; i++) {
    const r = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`).then((r) => r.json()).catch(() => ({}))
    const m = (r.messages ?? []).find((x: { Subject: string }) => subject.test(x.Subject))
    if (m) return m.Subject
    await new Promise((s) => setTimeout(s, 1000))
  }
  throw new Error(`aucun e-mail « ${subject} » reçu par ${to}`)
}
/** Texte complet du dernier e-mail reçu par `to` dont le sujet correspond. */
export async function mailText(to: string, subject: RegExp): Promise<string> {
  for (let i = 0; i < 20; i++) {
    const r = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`).then((r) => r.json()).catch(() => ({}))
    const m = (r.messages ?? []).find((x: { Subject: string }) => subject.test(x.Subject))
    if (m) return (await fetch(`${MAILPIT}/api/v1/message/${m.ID}`).then((r) => r.json())).Text as string
    await new Promise((s) => setTimeout(s, 1000))
  }
  throw new Error(`aucun e-mail « ${subject} » reçu par ${to}`)
}
export async function adminToken(): Promise<string | null> {
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) return null
  const r = await fetch(`${BACKEND}/auth/user/emailpass`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD }) })
  return (await r.json()).token ?? null
}
export const admin = (token: string, path: string, body?: unknown) =>
  fetch(`${BACKEND}${path}`, { method: body ? "POST" : "GET", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined }).then((r) => r.json())

export async function newShopper(browser: Browser, opts: Parameters<Browser["newContext"]>[0], dir: string, baseURL = process.env.STORE_URL ?? "http://localhost:8000") {
  const ctx = await browser.newContext({ ...opts, baseURL, recordVideo: { dir, size: { width: 1280, height: 800 } } })
  await ctx.addInitScript(OVERLAY)
  const page = await ctx.newPage()
  return { ctx, page }
}

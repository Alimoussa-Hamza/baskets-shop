import { expect, test, type BrowserContext, type Page } from "@playwright/test"
import { BACKEND, MAILPIT, admin, adminToken, caption, click, mailText, newShopper, type } from "./outils"

// Relance du panier abandonné (SLZ-7, docs/qa/CAHIER-DE-TESTS.md section 10). Le rappel part normalement 3 h
// après la dernière activité ; la recette le déclenche tout de suite (route admin réservée aux tests), avec
// toutes les autres règles. Prérequis : ADMIN_EMAIL / ADMIN_PASSWORD.
const DUO = "/cadeaux-naissance/coffrets-naissance/coffret-duo-creche-bain-personnalise"
const WIPES = "/cadeaux-naissance/accessoires-personnalises/lot-2-lingettes-lavables-coton"
test.describe.configure({ mode: "serial" })

const email = `relance.${Date.now()}@example.com`
let token: string | null = null
let first: { ctx: BrowserContext; page: Page }, cartId = "", resumeLink = "", unsubscribeLink = ""

const run = async (id: string) => (await admin(token!, "/admin/abandoned-carts/run", { cart_id: id })).result as string
const reminders = async () => ((await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${email} subject:"Votre panier vous attend"`)}`).then((r) => r.json())).messages ?? []).length as number
const cartOf = async (ctx: BrowserContext) => (await ctx.cookies()).find((c) => c.name === "cart_id_silaz")?.value ?? ""

async function startCheckout(p: Page) {
  await click(p, p.getByRole("link", { name: "Commander" }).or(p.getByRole("button", { name: "Commander" })).first())
  await expect(p.getByText("nous vous enverrons un seul rappel, que vous pourrez refuser en un clic")).toBeVisible() // information avant la saisie
  await type(p, p.getByLabel("Adresse e-mail"), email)
  await type(p, p.getByLabel("Prénom"), "Relance")
  await type(p, p.getByLabel("Nom", { exact: true }), "Panier")
  await type(p, p.getByLabel("Adresse de livraison"), "3 rue Cardinale")
  await type(p, p.getByLabel("Code postal"), "13100")
  await type(p, p.getByLabel("Ville"), "Aix-en-Provence")
  await type(p, p.getByLabel("Téléphone"), "06 98 76 54 32")
  await click(p, p.getByRole("button", { name: /continuer vers la livraison/i }))
  await expect(p.getByRole("button", { name: /continuer vers le paiement/i })).toBeVisible() // e-mail enregistré sur le panier
}

test.beforeAll(async ({ browser }, info) => {
  token = await adminToken()
  test.skip(!token, "ADMIN_EMAIL / ADMIN_PASSWORD non fournis")
  first = await newShopper(browser, { viewport: { width: 1440, height: 900 } }, info.project.outputDir + "/videos-relance")
})
test.beforeEach(async ({}, info) => { if (first) await caption(first.page, info.title) })
test.afterAll(async () => { await first?.ctx.close() })

test("RELANCE-01 Commande commencée puis abandonnée : un seul rappel, prénom brodé compris", async () => {
  const p = first.page
  await p.goto("/")
  await p.getByRole("button", { name: "Tout refuser" }).evaluate((el) => (el as HTMLElement).click())
  await p.goto(DUO)
  await type(p, p.getByLabel("Son prénom", { exact: true }), "Inès")
  await click(p, p.getByRole("checkbox", { name: /J'ai vérifié/ }))
  await click(p, p.getByRole("button", { name: "Ajouter au panier" }))
  await expect(p).toHaveURL(/\/panier$/)
  await startCheckout(p)
  cartId = await cartOf(first.ctx)
  expect(await run(cartId)).toBe("envoyé")
  const text = await mailText(email, /Votre panier vous attend/)
  expect(text).toContain("Inès")
  expect(text).toContain("personnalisations comprises")
  resumeLink = text.match(/https?:\/\/\S+\/panier\/reprendre\?c=\S+/)?.[0] ?? ""
  unsubscribeLink = text.match(/https?:\/\/\S+\/desabonnement\?t=\S+/)?.[0] ?? ""
  expect(resumeLink && unsubscribeLink, "liens de reprise et de désinscription").toBeTruthy()
  expect(await run(cartId)).toBe("déjà-relancé")
  expect(await reminders()).toBe(1)
})

test("RELANCE-02 Reprise sur un autre appareil : panier retrouvé avec la personnalisation", async ({ browser }, info) => {
  const other = await newShopper(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, info.project.outputDir + "/videos-relance-mobile")
  try {
    await other.page.goto(resumeLink)
    await expect(other.page).toHaveURL(/\/panier\?reprise=ok$/)
    await expect(other.page.getByRole("status")).toContainText("Votre panier est de retour")
    await expect(other.page.locator("main")).toContainText("Prénom : Inès")
    expect(await cartOf(other.ctx)).toBe(cartId)
  } finally { await other.ctx.close() }
})

test("RELANCE-03 Désinscription confirmée par un bouton : plus aucun rappel pour cette adresse", async ({ browser }, info) => {
  const p = first.page
  await p.goto(unsubscribeLink)
  expect(await reminders()).toBe(1) // ouvrir le lien ne suffit pas : il faut confirmer
  await click(p, p.getByRole("button", { name: "Ne plus recevoir de rappel" }))
  await expect(p.getByRole("status")).toContainText("vous ne recevrez plus de rappel de panier")
  const again = await newShopper(browser, { viewport: { width: 1440, height: 900 } }, info.project.outputDir + "/videos-relance-2")
  try {
    await again.page.goto(WIPES)
    await click(again.page, again.page.getByRole("button", { name: "Ajouter au panier" }))
    await expect(again.page).toHaveURL(/\/panier$/)
    await startCheckout(again.page)
    expect(await run(await cartOf(again.ctx))).toBe("désinscrit")
    expect(await reminders()).toBe(1)
  } finally { await again.ctx.close() }
})

test("RELANCE-04 Commande passée : pas de rappel, le lien de reprise le signale", async () => {
  const p = first.page
  await p.goto("/commande")
  await click(p, p.getByRole("button", { name: /continuer vers la livraison/i }))
  await click(p, p.getByRole("button", { name: /continuer vers le paiement/i }))
  const fake = p.getByRole("radio", { name: /Paiement factice/ })
  if (await fake.waitFor({ timeout: 10_000 }).then(() => true, () => false)) await click(p, fake) // bloc de paiement chargé
  await click(p, p.getByRole("checkbox", { name: /conditions générales/i }).or(p.getByRole("checkbox").last()).first())
  await click(p, p.getByRole("button", { name: /commander avec obligation de paiement/i }))
  await expect(p).toHaveURL(/confirmation/, { timeout: 60_000 })
  expect(await run(cartId)).toBe("commandé")
  await p.goto(resumeLink)
  await expect(p).toHaveURL(/\/panier\?reprise=commandee$/)
  await expect(p.getByRole("status")).toContainText("Cette commande a déjà été passée")
})

test("RELANCE-05 Lien falsifié refusé ; route d'envoi immédiat protégée", async () => {
  const p = first.page
  await p.goto(resumeLink.replace(/.{4}$/, "AAAA"))
  await expect(p).toHaveURL(/\/panier\?reprise=expiree$/)
  const r = await fetch(`${BACKEND}/admin/abandoned-carts/run`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ cart_id: cartId }) })
  expect(r.status, "sans connexion admin").toBe(401)
})

import { readFileSync } from "node:fs"
import { expect, test, type BrowserContext, type Page } from "@playwright/test"
import { BACKEND, admin, adminToken, caption, click, mailText, newShopper, type } from "./outils"

// Cahier « Personnalisation » (docs/qa/CAHIER-DE-TESTS.md, section 8) : boutique SILAZ, lancée par `npm run dev`
// (dossier apps/storefront, port 8000). Un seul client du début à la fin, curseur visible. Crée de vraies commandes
// dans la base LOCALE. Les cas « admin » demandent ADMIN_EMAIL et ADMIN_PASSWORD.
const SHOP = process.env.STORE_URL ?? "http://localhost:8000"
const DUO = "/cadeaux-naissance/coffrets-naissance/coffret-duo-creche-bain-personnalise"
const WIPES = "/cadeaux-naissance/accessoires-personnalises/lot-2-lingettes-lavables-coton"

test.describe.configure({ mode: "serial" })

let ctx: BrowserContext, page: Page
const jsErrors: string[] = []
const email = `qa.perso.${Date.now()}@example.com`
let orderNo = ""

const preview = () => page.getByRole("img", { name: /^Aperçu/ })
const nameField = () => page.getByLabel("Son prénom", { exact: true })
const addButton = () => page.getByRole("button", { name: "Ajouter au panier" })
const checkbox = () => page.getByRole("checkbox", { name: /J'ai vérifié/ })
// Le badge du mode développement de Next recouvre le bas gauche de l'écran (bouton « Tout refuser ») : clic direct
async function refuseCookies() {
  const b = page.getByRole("button", { name: "Tout refuser" })
  if (await b.isVisible().catch(() => false)) await b.evaluate((el: HTMLElement) => el.click())
}

test.beforeAll(async ({ browser }, info) => {
  ({ ctx, page } = await newShopper(browser, { viewport: { width: 1440, height: 900 } }, info.project.outputDir + "/videos-perso", SHOP))
  page.on("pageerror", (e) => jsErrors.push(`${page.url()} : ${e.message}`))
})
test.beforeEach(async ({}, info) => { await caption(page, info.title) })
test.afterEach(async ({}, info) => { await info.attach("écran", { body: await page.screenshot(), contentType: "image/png" }) })
test.afterAll(async () => { await ctx.close() })

test("PERS-01 Accueil : le prénom saisi s'affiche brodé et suit sur la fiche", async () => {
  await page.goto("/")
  await refuseCookies()
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Le premier cadeau qui porte son prénom")
  await type(page, page.getByLabel("Écrivez son prénom"), "Éléa")
  await expect(page.getByRole("img", { name: /Aperçu : Éléa brodé/ })).toBeVisible()
  await click(page, page.getByRole("link", { name: "Créer son coffret" }).first())
  await expect(page).toHaveURL(/prenom=/)
  await expect(nameField()).toHaveValue("Éléa")
  await expect(checkbox()).not.toBeChecked() // le client vérifie lui-même
})

test("PERS-02 Prénom : refus (vide, trop long, emoji, chiffres) et acceptation (accents, composé)", async () => {
  for (const [bad, msg] of [["", /Indiquez le prénom/], ["Maximilienne-Charlotte", /entre 2 et 18/], ["Léo 🐻", /que des lettres/], ["Léo2", /que des lettres/]] as const) {
    await type(page, nameField(), bad)
    await nameField().blur()
    await expect(page.getByText(msg)).toBeVisible()
  }
  await expect(preview()).not.toHaveAccessibleName(/🐻/) // jamais d'emoji dans l'aperçu
  for (const good of ["Éléa", "Jean-Baptiste"]) {
    await type(page, nameField(), good)
    await expect(page.getByText(/Brodé exactement comme vous l'écrivez/)).toBeVisible()
  }
})

test("PERS-03 Aperçu : coloris, motif et écriture suivent les choix", async () => {
  await type(page, nameField(), "Léo")
  await click(page, page.getByRole("button", { name: "Vert Sauge" }))
  await click(page, page.getByRole("button", { name: "Arc-en-ciel" }))
  await expect(preview()).toHaveAccessibleName(/Léo brodé, motif Arc-en-ciel, coloris Vert Sauge/)
  await click(page, page.getByRole("button", { name: /Classique/ }))
  await expect(page.getByText("Écriture : Classique")).toBeVisible()
  await expect(page.getByText(/Simulation indicative/)).toBeVisible()
})

test("PERS-04 Case obligatoire (orthographe + L221-28), décochée si le prénom change", async () => {
  await click(page, addButton())
  await expect(page.getByRole("alert").filter({ hasText: "Cochez la case" })).toBeVisible()
  await click(page, checkbox())
  await expect(page.getByText(/article L221-28, 3°/).first()).toBeVisible()
  await type(page, nameField(), "Léon")
  await expect(checkbox()).not.toBeChecked()
  await type(page, nameField(), "Léo")
})

test("PERS-05 Deux coffrets de même coloris, deux prénoms : deux lignes", async () => {
  await click(page, checkbox())
  await click(page, addButton())
  await expect(page).toHaveURL(/\/panier/)
  await page.goto(`${DUO}`)
  await type(page, nameField(), "Chloé")
  await click(page, page.getByRole("button", { name: "Vert Sauge" }))
  await click(page, checkbox())
  await click(page, addButton())
  await expect(page).toHaveURL(/\/panier/)
  await expect(page.getByText("Prénom : Léo")).toBeVisible()
  await expect(page.getByText("Prénom : Chloé")).toBeVisible()
  await expect(page.getByRole("heading", { name: "Duo Crèche & Bain — Cape + Pochon brodés" })).toHaveCount(2)
})

test("PERS-06 Article standard (lingettes) : sans case, livraison offerte dès 70 €", async () => {
  await page.goto(WIPES)
  await expect(page.getByRole("checkbox")).toHaveCount(0)
  await click(page, addButton())
  await expect(page).toHaveURL(/\/panier/)
  await expect(page.getByRole("link", { name: /Panier, 3 articles/ })).toBeVisible()
  // 59,90 + 59,90 + 12,90 ≥ 70 € : livraison offerte
  await expect(page.getByText("Offerte", { exact: true })).toBeVisible()
})

test("PERS-07 Commande : prénoms au récapitulatif, à la confirmation et dans l'e-mail", async () => {
  await click(page, page.getByRole("link", { name: "Commander" }).or(page.getByRole("button", { name: "Commander" })).first())
  await type(page, page.getByLabel("Adresse e-mail"), email)
  await type(page, page.getByLabel("Prénom"), "Camille")
  await type(page, page.getByLabel("Nom", { exact: true }), "Recette")
  await type(page, page.getByLabel("Adresse de livraison"), "1 cours Mirabeau")
  await type(page, page.getByLabel("Code postal"), "13100")
  await type(page, page.getByLabel("Ville"), "Aix-en-Provence")
  await type(page, page.getByLabel("Téléphone"), "06 12 34 56 78")
  await click(page, page.getByRole("button", { name: /continuer vers la livraison/i }))
  await click(page, page.getByRole("button", { name: /continuer vers le paiement/i }))
  const summary = page.getByRole("complementary", { name: "Résumé de commande" })
  await expect(summary.getByText("Prénom : Chloé")).toBeVisible()
  await expect(summary.getByText("Offerte")).toBeVisible()
  await expect(page.getByText(/4 à 6 jours ouvrés/).first()).toBeVisible()
  const fake = page.getByRole("radio", { name: /Paiement factice/ })
  if (await fake.isVisible()) await click(page, fake)
  await click(page, page.getByRole("checkbox"))
  await click(page, page.getByRole("button", { name: /commander avec obligation de paiement/i }))
  await expect(page).toHaveURL(/confirmation/, { timeout: 60_000 })
  orderNo = (await page.locator("main").textContent())?.match(/n[°o]\s*(\d+)/i)?.[1] ?? ""
  expect(orderNo, "numéro de commande").not.toBe("")
  await expect(page.locator("main")).toContainText("Prénom : Léo")
  await expect(page.locator("main")).toContainText("L221-28")
  const mail = await mailText(email, /Confirmation de votre commande/)
  expect(mail).toContain("Prénom : « Léo »")
  expect(mail).toContain("Prénom : « Chloé »")
  expect(mail).toContain("pour les articles non personnalisés")
})

test("PERS-08 Rétractation : coffrets exclus (L221-28), lingettes rétractables", async () => {
  expect(orderNo, "dépend de PERS-07").not.toBe("")
  await click(page, page.getByRole("contentinfo").getByRole("link", { name: /rétractation/ }))
  await type(page, page.getByLabel("Numéro de commande"), orderNo)
  await type(page, page.getByLabel("E-mail utilisé pour la commande"), email)
  await click(page, page.getByRole("button", { name: "Continuer" }))
  await expect(page.getByText(/Personnalisé : non rétractable/)).toHaveCount(2)
  await expect(page.getByText("Tous les articles rétractables")).toBeVisible()
  await click(page, page.getByRole("button", { name: "Confirmer la rétractation" }))
  await expect(page.getByRole("heading", { name: "Rétractation enregistrée" })).toBeVisible()
  const ack = await mailText(email, /rétractation/i)
  expect(ack).toContain("Lot de 2 lingettes")
  expect(ack).not.toContain("Duo Crèche & Bain")
})

test("PERS-09 Admin : encart Personnalisation, fiche atelier et export CSV (admin)", async ({ browser }, info) => {
  const token = await adminToken()
  test.skip(!token, "ADMIN_EMAIL / ADMIN_PASSWORD absents")
  const { orders } = await admin(token!, "/admin/orders?fields=id,display_id&order=-created_at&limit=20")
  const order = (orders as { id: string; display_id: number }[]).find((o) => String(o.display_id) === orderNo)
  expect(order, "commande retrouvée dans l'admin").toBeTruthy()

  const adm = await newShopper(browser, { viewport: { width: 1440, height: 900 }, acceptDownloads: true }, info.project.outputDir + "/videos-admin", BACKEND)
  const a = adm.page
  await a.goto("/app")
  await type(a, a.locator("input[name=email]"), process.env.ADMIN_EMAIL!)
  await type(a, a.locator("input[name=password]"), process.env.ADMIN_PASSWORD!)
  await click(a, a.getByRole("button", { name: /continue|continuer/i }))
  await a.waitForURL(/\/app\/orders/)

  await a.goto(`/app/orders/${order!.id}`)
  await expect(a.getByRole("heading", { name: "Personnalisation" })).toBeVisible({ timeout: 60_000 })
  await expect(a.getByRole("cell", { name: "Léo", exact: true })).toBeVisible()
  await expect(a.getByRole("cell", { name: "Chloé", exact: true })).toBeVisible()
  await a.getByRole("heading", { name: "Personnalisation" }).scrollIntoViewIfNeeded()
  await info.attach("admin – encart Personnalisation", { body: await a.screenshot({ fullPage: true }), contentType: "image/png" })

  const [sheet] = await Promise.all([a.context().waitForEvent("page"), click(a, a.getByRole("link", { name: /Fiche atelier/ }))])
  await sheet.waitForLoadState()
  await expect(sheet.locator(".name").filter({ hasText: "Chloé" })).toBeVisible()
  await expect(sheet.getByRole("button", { name: "Imprimer" })).toBeVisible()
  await info.attach("admin – fiche atelier", { body: await sheet.screenshot({ fullPage: true }), contentType: "image/png" })
  await sheet.close()

  await a.goto("/app/supplier-orders")
  await expect(a.getByRole("heading", { name: "Commandes fournisseur" })).toBeVisible()
  const [download] = await Promise.all([a.waitForEvent("download"), click(a, a.getByRole("button", { name: "Export CSV · En fabrication" }))])
  const bytes = readFileSync(await download.path())
  expect([...bytes.subarray(0, 3)], "BOM UTF-8").toEqual([0xef, 0xbb, 0xbf])
  const csv = bytes.toString("utf8")
  expect(csv).toContain(";Léo;")
  expect(csv).toContain(";Chloé;")
  await info.attach("admin – commandes fournisseur", { body: await a.screenshot({ fullPage: true }), contentType: "image/png" })
  await adm.ctx.close()
})

test("PERS-10 Aucune erreur JavaScript pendant la recette", async () => {
  expect(jsErrors).toEqual([])
})

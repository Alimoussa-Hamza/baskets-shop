import { devices, expect, test, type BrowserContext, type Page } from "@playwright/test"
import { BACKEND, MAILPIT, admin, adminToken, caption, click, euros, mailText, newShopper, type, waitForMail } from "./outils"

// Cahier de tests de la boutique SILAZ (docs/qa/CAHIER-DE-TESTS.md, sections 1 à 7) : un test par identifiant,
// dans l'ordre d'un vrai client, sur un seul navigateur (même panier du début à la fin). Le parcours de commande
// passe par les lingettes, article standard (sans broderie, donc rétractable) ; la personnalisation a sa propre
// suite (personnalisation.spec.ts). Curseur visible ; crée de vraies commandes dans la base LOCALE.
const RAYON = "/cadeaux-naissance"
const WIPES = `${RAYON}/accessoires-personnalises/lot-2-lingettes-lavables-coton`
const DUO = `${RAYON}/coffrets-naissance/coffret-duo-creche-bain-personnalise`

test.describe.configure({ mode: "serial" })

let ctx: BrowserContext, page: Page
const jsErrors: string[] = []
const email = `qa.${Date.now()}@example.com`
let orderNo = ""

test.beforeAll(async ({ browser }, info) => {
  ({ ctx, page } = await newShopper(browser, { viewport: { width: 1440, height: 900 } }, info.project.outputDir + "/videos"))
  page.on("pageerror", (e) => jsErrors.push(`${page.url()} : ${e.message}`))
})
test.beforeEach(async ({}, info) => { await caption(page, info.title) })
test.afterEach(async ({}, info) => { await info.attach("écran", { body: await page.screenshot(), contentType: "image/png" }) })
test.afterAll(async () => { await ctx.close() }) // termine la vidéo

const summaryTotal = async () => euros(await page.getByRole("complementary", { name: "Récapitulatif" }).getByText(/Total TTC/).locator("..").locator("span").last().textContent())

// ---------- 1. Navigation
test("NAV-02 Bandeau cookies : « Tout refuser » le ferme durablement", async () => {
  await page.goto("/")
  const refuse = page.getByRole("button", { name: "Tout refuser" })
  // Le badge du mode développement de Next recouvre le bas gauche de l'écran : clic direct sur le bouton
  await refuse.evaluate((el: HTMLElement) => el.click())
  await expect(refuse).toBeHidden()
  await page.reload()
  await expect(page.getByRole("button", { name: "Tout refuser" })).toBeHidden()
})

test("NAV-01 Accueil : promesse, prix, articles", async () => {
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Le premier cadeau qui porte son prénom")
  await expect(page.getByText(/59,90\s€, la cape et son pochon brodés/)).toBeVisible()
  await expect(page.getByRole("heading", { name: "Pour ses tout premiers moments" })).toBeVisible()
  await expect(page.locator("main article")).toHaveCount(4)
})

test("NAV-06 Questions : une réponse se déplie", async () => {
  await click(page, page.getByText("Combien de temps pour le recevoir ?"))
  await expect(page.getByText(/Comptez 4 à 6 jours ouvrés/)).toBeVisible()
})

test("NAV-03 Menu : chaque rubrique s'ouvre", async () => {
  const nav = page.getByRole("navigation", { name: "Principal" })
  await click(page, nav.getByRole("link", { name: "Tout voir" }))
  await expect(page.getByRole("heading", { level: 1, name: "Cadeaux de naissance" })).toBeVisible()
  await click(page, nav.getByRole("link", { name: "Coffrets" }))
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Coffrets")
  await click(page, nav.getByRole("link", { name: "Accessoires" }))
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Accessoires")
})

test("NAV-05 Page inexistante : 404 lisible", async () => {
  const r = await page.goto("/n-existe-pas")
  expect(r?.status()).toBe(404)
  await expect(page.locator("main")).not.toBeEmpty()
})

// ---------- 2. Catalogue
test("CAT-01 Rayon : texte, catégories, 4 articles", async () => {
  await page.goto(RAYON)
  await expect(page.getByRole("heading", { level: 1, name: "Cadeaux de naissance" })).toBeVisible()
  await expect(page.getByText(/Chez SILAZ, chaque pièce est brodée à son prénom/)).toBeVisible()
  await expect(page.locator("main article")).toHaveCount(4)
})

test("CAT-02 Filtre couleur", async () => {
  const panel = page.getByRole("complementary", { name: "Filtres" })
  await click(page, panel.getByRole("button", { name: /^Vert Sauge/ }))
  await expect(page.getByRole("button", { name: "Retirer le filtre Vert Sauge" })).toBeVisible()
  await expect(page.locator("main article")).toHaveCount(2) // coffret et pochon
  await click(page, page.getByRole("button", { name: "Retirer le filtre Vert Sauge" }))
  await expect(page.locator("main article")).toHaveCount(4)
})

test("CAT-03 Tri par prix croissant", async () => {
  const sort = page.getByRole("combobox")
  await click(page, sort)
  await sort.selectOption("prix-asc")
  await page.waitForTimeout(400)
  const prices = (await page.locator("article p.whitespace-nowrap").allTextContents()).map(euros)
  expect(prices.length).toBe(4)
  expect(prices).toEqual([...prices].sort((a, b) => a - b))
})

test("CAT-04 Catégorie Accessoires", async () => {
  await click(page, page.locator("main").getByRole("link", { name: /^Accessoires/ }).first())
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Accessoires")
  await expect(page.locator("main article")).toHaveCount(3)
})

// ---------- 3. Fiche d'un article standard
test("PDP-01 Lingettes : prix, délai, ajout sans personnalisation", async () => {
  await page.goto(WIPES)
  await expect(page.getByRole("heading", { level: 1, name: "Lot de 2 lingettes lavables en coton" })).toBeVisible()
  await expect(page.locator("main").getByText("12,90 €").first()).toBeVisible()
  await expect(page.getByText(/Livré chez vous en 4 à 6 jours ouvrés/)).toBeVisible()
  await expect(page.getByRole("checkbox")).toHaveCount(0) // pas de case L221-28 : article rétractable
  await click(page, page.getByRole("button", { name: "Ajouter au panier" }))
  await expect(page).toHaveURL(/\/panier$/)
  await expect(page.getByRole("link", { name: "Panier, 1 article" })).toBeVisible()
})

// ---------- 4. Panier
test("CART-01 Quantité + / −", async () => {
  const before = await summaryTotal()
  await click(page, page.getByRole("button", { name: "Ajouter un article" }))
  await expect.poll(summaryTotal).not.toBe(before)
  await expect(page.getByRole("link", { name: "Panier, 2 articles" })).toBeVisible()
  await click(page, page.getByRole("button", { name: "Retirer un article" }))
  await expect.poll(summaryTotal).toBe(before)
  await expect(page.getByRole("link", { name: "Panier, 1 article" })).toBeVisible()
})

test("CART-02 Code promo invalide refusé", async () => {
  await click(page, page.getByRole("button", { name: /Code promotionnel/ }))
  await type(page, page.getByLabel("Code promotionnel"), "FAUX123")
  await click(page, page.getByRole("button", { name: "Appliquer" }))
  await expect(page.getByText("Ce code n'est pas valide.")).toBeVisible()
})

test("CART-03 Code NOEL10 : −10 % et total cohérent", async () => {
  await type(page, page.getByLabel("Code promotionnel"), "NOEL10")
  await click(page, page.getByRole("button", { name: "Appliquer" }))
  const summary = page.getByRole("complementary", { name: "Récapitulatif" })
  await expect(summary.getByText("Réduction")).toBeVisible({ timeout: 15_000 })
  const line = async (label: string) => euros(await summary.locator("div").filter({ has: page.locator("dt", { hasText: label }) }).locator("dd").textContent())
  const sub = await line("Sous-total"), discount = await line("Réduction"), shipping = await line("Livraison")
  expect(discount).toBeCloseTo(sub * 0.1, 2)
  expect(Math.round((sub - discount + shipping) * 100)).toBe(Math.round((await summaryTotal()) * 100))
})

test("CART-04 Suppression : panier vide, puis nouvel article", async () => {
  await click(page, page.getByRole("button", { name: "Supprimer" }))
  await expect(page.getByText("Votre panier est vide")).toBeVisible()
  await click(page, page.getByRole("link", { name: "Voir les articles" }))
  await click(page, page.locator("main article a", { hasText: "lingettes" }))
  await expect(page).toHaveURL(new RegExp(`${WIPES}$`))
  await click(page, page.getByRole("button", { name: "Ajouter au panier" }))
  await expect(page).toHaveURL(/\/panier$/)
})

// ---------- 5. Commande
test("CHK-01 Formulaire vide refusé", async () => {
  await click(page, page.getByRole("link", { name: "Commander" }).or(page.getByRole("button", { name: "Commander" })).first())
  await expect(page).toHaveURL(/\/commande$/)
  await click(page, page.getByRole("button", { name: /continuer vers la livraison/i }))
  await expect(page.locator("main").getByRole("alert").first()).toBeVisible()
  await expect(page.getByRole("button", { name: /continuer vers le paiement/i })).toBeHidden()
})

test("CHK-02 Téléphone invalide refusé", async () => {
  await type(page, page.getByLabel("Adresse e-mail"), email)
  await type(page, page.getByLabel("Prénom"), "Camille")
  await type(page, page.getByLabel("Nom", { exact: true }), "Recette")
  await type(page, page.getByLabel("Adresse de livraison"), "1 cours Mirabeau")
  await type(page, page.getByLabel("Code postal"), "13100")
  await type(page, page.getByLabel("Ville"), "Aix-en-Provence")
  await type(page, page.getByLabel("Téléphone"), "abc")
  await click(page, page.getByRole("button", { name: /continuer vers la livraison/i }))
  await expect(page.getByText(/numéro de téléphone valide/)).toBeVisible()
})

test("CHK-03 Livraison et délai annoncé", async () => {
  await type(page, page.getByLabel("Téléphone"), "06 12 34 56 78")
  await click(page, page.getByRole("button", { name: /continuer vers la livraison/i }))
  await click(page, page.getByRole("button", { name: /continuer vers le paiement/i }))
  await expect(page.getByText(/4 à 6 jours ouvrés/).first()).toBeVisible()
})

test("CHK-04 CGV obligatoires", async () => {
  const fake = page.getByRole("radio", { name: /Paiement factice/ })
  await expect(fake.or(page.getByRole("note").filter({ hasText: "Mode test" }))).toBeVisible()
  if (await fake.isVisible()) await click(page, fake)
  await click(page, page.getByRole("button", { name: /commander avec obligation de paiement/i }))
  await expect(page.locator("main").getByRole("alert").filter({ hasText: "conditions générales de vente" })).toBeVisible()
})

test("CHK-05 Commande confirmée, panier vidé", async () => {
  await click(page, page.getByRole("checkbox"))
  await click(page, page.getByRole("button", { name: /commander avec obligation de paiement/i }))
  await expect(page).toHaveURL(/confirmation/, { timeout: 60_000 })
  orderNo = (await page.locator("main").textContent())?.match(/n[°o]\s*(\d+)/i)?.[1] ?? ""
  expect(orderNo, "numéro de commande").not.toBe("")
  await expect(page.locator("main")).toContainText("4 à 6 jours ouvrés")
  await expect(page.getByRole("link", { name: "Panier, 0 article" })).toBeVisible()
})

test("CHK-06 E-mail de confirmation", async () => {
  expect(orderNo, "dépend de CHK-05").not.toBe("")
  expect(await waitForMail(email, /Confirmation de votre commande/)).toContain(orderNo)
})

// ---------- 5 bis. Suivi de commande (sans compte)
test("SUIVI-01 Suivi depuis la confirmation : étape, articles, jamais l'adresse", async () => {
  expect(orderNo, "dépend de CHK-05").not.toBe("")
  await page.goto("/commande/confirmation")
  await click(page, page.locator("main").getByRole("link", { name: "Suivre ma commande" }))
  await expect(page).toHaveURL(new RegExp(`/suivi\\?commande=${orderNo}$`))
  await expect(page.getByLabel("Numéro de commande")).toHaveValue(orderNo)
  await type(page, page.getByLabel("E-mail utilisé pour la commande"), email.toUpperCase()) // majuscules ignorées
  await click(page, page.getByRole("button", { name: "Voir ma commande" }))
  const status = page.getByRole("status")
  await expect(status).toContainText(`Commande n° ${orderNo}`)
  await expect(status.getByRole("heading", { level: 2 })).toHaveText(/Commande reçue|En broderie/)
  await expect(page.getByRole("list", { name: "Étapes de la commande" }).getByRole("listitem")).toHaveCount(4)
  await expect(page.locator("main")).toContainText("Lot de 2 lingettes")
  await expect(page.locator("main")).toContainText("Arrivée estimée")
  await expect(page.locator("main")).not.toContainText("Mirabeau")
})

test("SUIVI-02 Mauvais e-mail ou numéro inconnu : même réponse", async () => {
  await page.goto("/suivi")
  await type(page, page.getByLabel("Numéro de commande"), orderNo)
  await type(page, page.getByLabel("E-mail utilisé pour la commande"), "quelqu.un@example.com")
  await click(page, page.getByRole("button", { name: "Voir ma commande" }))
  const wrongEmail = await page.locator("main").getByRole("alert").textContent()
  await page.getByLabel("Numéro de commande").fill("999999999")
  await page.getByLabel("E-mail utilisé pour la commande").fill(email)
  await click(page, page.getByRole("button", { name: "Voir ma commande" }))
  await expect(page.locator("main").getByRole("alert")).toHaveText(wrongEmail!)
  expect(wrongEmail).toContain("Aucune commande ne correspond")
})

// ---------- Factures (SLZ-5)
type MailMsg = { ID: string; Subject: string; Attachments?: { FileName: string; ContentType: string; Size: number }[] }
async function mailWith(to: string, subject: RegExp): Promise<MailMsg> {
  for (let i = 0; i < 20; i++) {
    const r = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`).then((r) => r.json()).catch(() => ({}))
    const m = (r.messages ?? []).find((x: { Subject: string }) => subject.test(x.Subject))
    if (m) return fetch(`${MAILPIT}/api/v1/message/${m.ID}`).then((r) => r.json())
    await new Promise((s) => setTimeout(s, 1000))
  }
  throw new Error(`aucun e-mail « ${subject} » reçu par ${to}`)
}
let invoiceNo = ""

test("FACT-01 Facture PDF jointe à la confirmation, numéro SZ-année-000000", async () => {
  expect(orderNo, "dépend de CHK-05").not.toBe("")
  const m = await mailWith(email, /Confirmation de votre commande/)
  const pdf = (m.Attachments ?? []).find((a) => a.ContentType === "application/pdf")
  expect(pdf, "facture en pièce jointe").toBeTruthy()
  invoiceNo = pdf!.FileName.match(/^Facture-(SZ-\d{4}-\d{6})\.pdf$/)?.[1] ?? ""
  expect(invoiceNo, pdf!.FileName).not.toBe("")
  expect(pdf!.Size).toBeGreaterThan(2000)
  expect(await mailText(email, /Confirmation de votre commande/)).toContain(`Votre facture ${invoiceNo} est jointe`)
})

test("FACT-02 Renvoi depuis le suivi : même numéro, envoyé à l'e-mail de la commande", async () => {
  expect(invoiceNo, "dépend de FACT-01").not.toBe("")
  await page.goto(`/suivi?commande=${orderNo}`)
  await type(page, page.getByLabel("E-mail utilisé pour la commande"), email)
  await click(page, page.getByRole("button", { name: "Voir ma commande" }))
  await click(page, page.getByRole("button", { name: "Recevoir ma facture par e-mail" }))
  await expect(page.locator("main").getByText("Facture envoyée à l'adresse de la commande")).toBeVisible()
  const m = await mailWith(email, /^Votre facture /)
  expect(m.Subject).toBe(`Votre facture ${invoiceNo} (commande n° ${orderNo})`)
  expect(m.Attachments?.map((a) => a.FileName)).toEqual([`Facture-${invoiceNo}.pdf`])
})

test("FACT-03 Admin : facture de la commande en PDF, numéro inchangé (admin)", async () => {
  const token = await adminToken()
  test.skip(!token, "ADMIN_EMAIL / ADMIN_PASSWORD non fournis")
  const { orders } = await admin(token!, "/admin/orders?fields=id,display_id&order=-created_at&limit=20") // la recherche q= renvoie aussi 1290, 2900…
  const o = orders.find((x: { display_id: number }) => String(x.display_id) === orderNo)
  const r = await fetch(`${BACKEND}/admin/orders/${o.id}/invoice?download=1`, { headers: { Authorization: `Bearer ${token}` } })
  expect(r.headers.get("content-type")).toBe("application/pdf")
  expect(r.headers.get("content-disposition")).toBe(`attachment; filename="Facture-${invoiceNo}.pdf"`)
  expect(Buffer.from(await r.arrayBuffer()).subarray(0, 5).toString()).toBe("%PDF-")
})

test("SUIVI-03 Expédition saisie dans l'admin : n° de suivi, lien transporteur, e-mail (admin)", async () => {
  const token = await adminToken()
  test.skip(!token, "ADMIN_EMAIL / ADMIN_PASSWORD non fournis")
  const { supplier_orders } = await admin(token!, "/admin/supplier-orders")
  const spo = supplier_orders.find((s: { order_display_id: number }) => String(s.order_display_id) === orderNo)
  expect(spo, "commande atelier de la commande QA").toBeTruthy()
  await admin(token!, `/admin/supplier-orders/${spo.id}/ship`, { tracking_number: "6A00000QA01", carrier: "Colissimo" })
  await page.goto(`/suivi?commande=${orderNo}`)
  await type(page, page.getByLabel("E-mail utilisé pour la commande"), email)
  await click(page, page.getByRole("button", { name: "Voir ma commande" }))
  await expect(page.getByRole("status").getByRole("heading", { level: 2 })).toHaveText("Expédiée")
  await expect(page.locator("main")).toContainText("Colissimo : 6A00000QA01")
  await expect(page.getByRole("link", { name: /Suivre chez le transporteur/ })).toHaveAttribute("href", /laposte\.fr.*6A00000QA01/)
  expect(await mailText(email, /est en route/)).toContain(`/suivi?commande=${orderNo}`)
})

// ---------- Avis clients (SLZ-6) : invitation depuis l'admin, dépôt, modération, affichage
let adminPage: Page | null = null, adminCtx: BrowserContext | null = null, reviewLink = ""
const reviewStamp = `Avis recette ${Date.now()}`
test.afterAll(async () => { await adminCtx?.close() })

test("AVIS-01 Invitation depuis la fiche commande, dépôt de l'avis par le lien reçu (admin)", async ({ browser }, info) => {
  const token = await adminToken()
  test.skip(!token, "ADMIN_EMAIL / ADMIN_PASSWORD non fournis")
  const { orders } = await admin(token!, "/admin/orders?fields=id,display_id&order=-created_at&limit=20")
  const order = (orders as { id: string; display_id: number }[]).find((o) => String(o.display_id) === orderNo)
  const adm = await newShopper(browser, { viewport: { width: 1440, height: 900 } }, info.project.outputDir + "/videos-admin", BACKEND)
  adminCtx = adm.ctx; adminPage = adm.page
  const a = adm.page
  await a.goto("/app")
  await type(a, a.locator("input[name=email]"), process.env.ADMIN_EMAIL!)
  await type(a, a.locator("input[name=password]"), process.env.ADMIN_PASSWORD!)
  await click(a, a.getByRole("button", { name: /continue|continuer/i }))
  await a.waitForURL(/\/app\/orders/)
  await a.goto(`/app/orders/${order!.id}`)
  await expect(a.getByRole("heading", { name: "Avis client" })).toBeVisible({ timeout: 60_000 })
  await click(a, a.getByRole("button", { name: /Envoyer l'invitation maintenant|Renvoyer l'invitation/ }))
  await expect(a.getByText("Invitation envoyée au client")).toBeVisible()

  reviewLink = (await mailText(email, /Votre avis sur votre commande/)).match(/https?:\/\/\S+\/avis\?t=\S+/)?.[0] ?? ""
  expect(reviewLink, "lien personnel dans l'e-mail").not.toBe("")
  await page.goto(reviewLink)
  const form = page.getByRole("region", { name: "Lot de 2 lingettes lavables en coton" })
  await expect(form.getByLabel("Nom affiché")).toHaveValue("Camille R.")
  await click(page, form.getByRole("button", { name: "Publier mon avis" }))
  await expect(form.getByRole("alert")).toHaveText("Choisissez une note de 1 à 5 étoiles.")
  await click(page, form.locator("label", { has: page.getByRole("radio", { name: /^4 sur 5/ }) })) // clic sur la 4e étoile
  await expect(form.getByRole("radio", { name: /^4 sur 5/ })).toBeChecked()
  await type(page, form.getByLabel("Votre avis"), `Douces et bien finies. ${reviewStamp}`)
  await click(page, form.getByRole("button", { name: "Publier mon avis" }))
  await expect(form.getByRole("status")).toContainText("Merci ! Votre avis est bien reçu")
  await page.goto(WIPES)
  await expect(page.locator("main")).not.toContainText(reviewStamp) // pas publié avant relecture
})

test("AVIS-02 Modération : refus seulement avec un motif de la charte (admin)", async () => {
  test.skip(!adminPage, "dépend d'AVIS-01")
  const a = adminPage!
  await a.goto("/app/avis")
  const card = a.locator("div.flex.flex-col.gap-y-3").filter({ hasText: reviewStamp })
  await expect(card).toBeVisible({ timeout: 60_000 })
  await expect(card.getByRole("button", { name: "Refuser" })).toBeDisabled()
  await click(a, card.getByRole("combobox"))
  await click(a, a.getByRole("option", { name: "Sans rapport avec le produit ou la commande" }))
  await click(a, card.getByRole("button", { name: "Refuser" }))
  await expect(a.getByText("Avis refusé")).toBeVisible()
  await click(a, a.getByRole("tab", { name: "Refusés" }))
  await expect(a.locator("div.flex.flex-col.gap-y-3").filter({ hasText: reviewStamp })).toContainText("Refusé : Sans rapport")
  await page.goto(WIPES)
  await expect(page.locator("main")).not.toContainText(reviewStamp)
})

test("AVIS-03 Publication : avis daté, achat vérifié, note en tête de fiche et pour Google (admin)", async () => {
  test.skip(!adminPage, "dépend d'AVIS-01")
  const a = adminPage!
  await click(a, a.locator("div.flex.flex-col.gap-y-3").filter({ hasText: reviewStamp }).getByRole("button", { name: "Publier" }))
  await expect(a.getByText("Avis publié")).toBeVisible()
  await expect.poll(async () => { await page.goto(WIPES); return page.locator("#avis").getByText(reviewStamp).isVisible() }, { timeout: 10_000 }).toBe(true)
  const item = page.locator("#avis li").filter({ hasText: reviewStamp })
  await expect(item).toContainText("Camille R. · Achat vérifié · avis du")
  await expect(item.getByRole("img", { name: "Note : 4 sur 5" })).toBeVisible()
  await expect(page.locator("main").getByRole("link", { name: /avis$/ }).first()).toHaveAttribute("href", "#avis")
  const ld = await page.locator('script[type="application/ld+json"]').allTextContents()
  expect(ld.some((t) => t.includes('"AggregateRating"')), "note moyenne dans les données structurées").toBe(true)
})

test("AVIS-04 Lien déjà utilisé, lien falsifié, charte accessible", async () => {
  test.skip(!reviewLink, "dépend d'AVIS-01")
  await page.goto(reviewLink)
  await expect(page.getByRole("region", { name: "Lot de 2 lingettes lavables en coton" }).getByRole("status")).toContainText("Merci ! Votre avis est bien reçu")
  await page.goto(reviewLink.replace(/.{4}$/, "AAAA"))
  await expect(page.locator("main").getByRole("alert")).toContainText("Ce lien n'est plus valable")
  await page.goto(WIPES)
  await click(page, page.getByRole("link", { name: "Comment nous contrôlons les avis" }))
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Comment nous contrôlons les avis")
  await expect(page.locator("main")).toContainText("n'est jamais refusé à cause de sa note")
})

test("SUIVI-04 Suivi sur petit écran (360 px) : lisible, sans débordement", async ({ browser }, info) => {
  const m = await newShopper(browser, { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }, info.outputDir + "/video-360")
  try {
    await m.page.goto(`/suivi?commande=${orderNo}`)
    await m.page.getByLabel("E-mail utilisé pour la commande").fill(email)
    await m.page.getByRole("button", { name: "Voir ma commande" }).click()
    await expect(m.page.getByRole("status")).toContainText(`Commande n° ${orderNo}`)
    expect(await m.page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
    await info.attach("suivi 360 px", { body: await m.page.screenshot({ fullPage: true }), contentType: "image/png" })
  } finally { await m.ctx.close() }
})

// ---------- 5 ter. Contact (SLZ-2)
const INBOX = process.env.CONTACT_INBOX ?? "boutique@silaz.test"
const inboxMail = async (text: string) =>
  ((await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${INBOX} "${text}"`)}`).then((r) => r.json())).messages ?? []) as { Subject: string; ReplyTo: { Address: string }[] }[]

test("CONT-01 Message depuis le pied de page : contrôles, envoi, réponse directe, accusé", async () => {
  const stamp = `QA-${Date.now()}`
  await click(page, page.getByRole("contentinfo").getByRole("link", { name: "Nous écrire" }))
  await expect(page).toHaveURL(/\/contact$/)
  await click(page, page.getByRole("button", { name: "Envoyer le message" }))
  await expect(page.getByText("Indiquez votre nom")).toBeVisible()
  await expect(page.getByText("Indiquez une adresse e-mail valide")).toBeVisible()
  await expect(page.getByText("Écrivez votre message")).toBeVisible()
  await expect(page.getByLabel("Votre nom")).toBeFocused()
  await type(page, page.getByLabel("Votre nom"), "Camille Recette")
  await type(page, page.getByLabel("Votre e-mail"), email)
  await click(page, page.getByText("Ma commande", { exact: true }))
  await type(page, page.getByLabel("Votre message"), `Bonjour, le prénom peut-il encore être corrigé ? ${stamp}`)
  await click(page, page.getByRole("button", { name: "Envoyer le message" }))
  await expect(page.getByText("Indiquez le numéro de commande")).toBeVisible()
  await type(page, page.getByLabel(/Numéro de commande/), orderNo)
  await click(page, page.getByRole("button", { name: "Envoyer le message" }))
  await expect(page.getByRole("status")).toContainText("Message envoyé")
  await expect.poll(async () => (await inboxMail(stamp)).length, { timeout: 15_000 }).toBe(1)
  const [m] = await inboxMail(stamp)
  expect(m.Subject).toBe(`[Contact] Ma commande – commande n° ${orderNo} – Camille Recette`)
  expect(m.ReplyTo.map((r) => r.Address)).toEqual([email])
  expect(await mailText(email, /Nous avons bien reçu votre message/)).toContain(stamp)
})

test("CONT-02 Robot (champ piège rempli) : réponse normale, rien n'est transmis", async () => {
  const stamp = `ROBOT-${Date.now()}`
  await page.goto("/contact")
  await page.getByLabel("Votre nom").fill("Robot")
  await page.getByLabel("Votre e-mail").fill("robot@example.com")
  await page.getByLabel("Votre message").fill(`Achetez nos liens ${stamp}`)
  await page.locator("#contact-website").fill("https://spam.example")
  await click(page, page.getByRole("button", { name: "Envoyer le message" }))
  await expect(page.getByRole("status")).toContainText("Message envoyé")
  await page.waitForTimeout(3000)
  expect(await inboxMail(stamp)).toHaveLength(0)
})

test("CONT-03 Depuis la fiche produit et le suivi ; petit écran sans débordement", async ({ browser }, info) => {
  await page.goto(WIPES)
  await click(page, page.getByRole("link", { name: "Écrivez-nous" }))
  await expect(page).toHaveURL(/\/contact\?sujet=avant_achat$/)
  await expect(page.getByRole("radio", { name: "Une question avant d'acheter" })).toBeChecked()
  await page.goto(`/suivi?commande=${orderNo}`)
  await page.getByLabel("E-mail utilisé pour la commande").fill(email)
  await click(page, page.getByRole("button", { name: "Voir ma commande" }))
  await click(page, page.locator("main").getByRole("link", { name: "Écrivez-nous" }))
  await expect(page.getByRole("radio", { name: "Ma commande" })).toBeChecked()
  await expect(page.getByLabel(/Numéro de commande/)).toHaveValue(orderNo)
  const m = await newShopper(browser, { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }, info.outputDir + "/video-360")
  try {
    await m.page.goto("/contact")
    expect(await m.page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
    await info.attach("contact 360 px", { body: await m.page.screenshot({ fullPage: true }), contentType: "image/png" })
  } finally { await m.ctx.close() }
})

// ---------- 6. Après-vente et pages légales
test("POST-01 Rétractation en ligne + accusé (article standard)", async () => {
  expect(orderNo, "dépend de CHK-05").not.toBe("")
  await click(page, page.getByRole("contentinfo").getByRole("link", { name: /rétractation/ }))
  await type(page, page.getByLabel("Numéro de commande"), orderNo)
  await type(page, page.getByLabel("E-mail utilisé pour la commande"), email)
  await click(page, page.getByRole("button", { name: "Continuer" }))
  await click(page, page.getByRole("button", { name: "Confirmer la rétractation" }))
  await expect(page.getByRole("heading", { name: "Rétractation enregistrée" })).toBeVisible()
  expect(await waitForMail(email, /rétractation/i)).toContain(orderNo)
})

test("LEG-01 Toutes les pages du pied de page répondent", async () => {
  const links = await page.getByRole("contentinfo").locator('a[href^="/"]').evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href")!))])
  expect(links.length).toBeGreaterThanOrEqual(8)
  for (const href of links) {
    await click(page, page.getByRole("contentinfo").locator(`a[href="${href}"]`).first())
    await expect(page).toHaveURL(new RegExp(`${href.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`))
    await expect(page.locator("main"), href).not.toBeEmpty()
  }
})

// ---------- 7. Données (admin), mobile et robustesse
test("CART-05 Article retiré de la vente : enlevé du panier avec un message (admin)", async () => {
  const token = await adminToken()
  test.skip(!token, "ADMIN_EMAIL / ADMIN_PASSWORD non fournis")
  const { products } = await admin(token!, "/admin/products?handle=lot-2-lingettes-lavables-coton&fields=id,title")
  const p = products[0]
  await page.goto(WIPES)
  await click(page, page.getByRole("button", { name: "Ajouter au panier" }))
  await expect(page).toHaveURL(/\/panier$/)
  await admin(token!, `/admin/products/${p.id}`, { status: "draft" })
  try {
    await page.reload()
    await expect(page.getByRole("status")).toContainText("n'est plus en vente")
    await expect(page.getByText("Votre panier est vide")).toBeVisible()
  } finally {
    await admin(token!, `/admin/products/${p.id}`, { status: "published" })
  }
})

test("ADM-01 Modification dans l'admin visible en moins de 10 s (admin)", async () => {
  const token = await adminToken()
  test.skip(!token, "ADMIN_EMAIL / ADMIN_PASSWORD non fournis")
  const { products } = await admin(token!, "/admin/products?handle=lot-2-lingettes-lavables-coton&fields=id,subtitle")
  const { id, subtitle } = products[0]
  await admin(token!, `/admin/products/${id}`, { subtitle: "Recette QA en cours" })
  try {
    await expect.poll(async () => { await page.goto(WIPES); return page.getByText("Recette QA en cours").isVisible() }, { timeout: 10_000 }).toBe(true)
  } finally {
    await admin(token!, `/admin/products/${id}`, { subtitle })
  }
})

test("PRIX-01 Promotion : prix barré conforme (30 jours) sur la fiche et la carte, retiré à la fin (admin)", async () => {
  const token = await adminToken()
  test.skip(!token, "ADMIN_EMAIL / ADMIN_PASSWORD non fournis")
  const { products } = await admin(token!, "/admin/products?handle=lot-2-lingettes-lavables-coton&fields=id,variants.id,variants.metadata")
  const v = products[0].variants[0]
  expect(Number(v.metadata?.price_ref_30d), "prix de référence relevé par le backend").toBe(12.9)
  const { price_list } = await admin(token!, "/admin/price-lists", {
    title: `QA prix barré ${Date.now()}`, description: "Recette automatique", type: "sale", status: "active",
    prices: [{ amount: 9.9, currency_code: "eur", variant_id: v.id }],
  })
  try {
    await expect.poll(async () => { await page.goto(WIPES); return page.getByText("−23 %").isVisible() }, { timeout: 10_000 }).toBe(true)
    const main = page.locator("main")
    await expect(main.locator("s").first()).toHaveText(/au lieu de\s*12,90\s€/)
    await expect(main.getByText(/9,90\s€/).first()).toBeVisible()
    await expect(main.getByText("prix le plus bas pratiqué au cours des 30 jours précédant la réduction")).toBeVisible()
    await page.goto(RAYON)
    const card = page.locator("main article").filter({ hasText: "lingettes" })
    await expect(card).toContainText("−23 %")
    await expect(card.locator("s")).toHaveText(/12,90\s€/)
  } finally {
    await fetch(`${BACKEND}/admin/price-lists/${price_list.id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } })
  }
  await expect.poll(async () => { await page.goto(WIPES); return page.locator("main s").count() }, { timeout: 10_000 }).toBe(0)
  await expect(page.locator("main").getByText(/12,90\s€/).first()).toBeVisible()
})

test("MOB-01 Parcours iPhone : menu, personnalisation, panier", async ({ browser }, info) => {
  const m = await newShopper(browser, { ...devices["iPhone 13"] }, info.outputDir + "/video-mobile")
  const p = m.page
  try {
    await p.goto("/")
    await caption(p, info.title)
    const refuse = p.getByRole("button", { name: "Tout refuser" })
    if (await refuse.isVisible().catch(() => false)) await refuse.evaluate((el: HTMLElement) => el.click())
    await click(p, p.getByRole("button", { name: "Ouvrir le menu" }))
    await click(p, p.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "Coffrets", exact: true }))
    await expect(p.getByRole("heading", { level: 1 })).toHaveText("Coffrets")
    await click(p, p.locator("main article a").first())
    await expect(p).toHaveURL(new RegExp(`${DUO}$`))
    await type(p, p.getByLabel("Son prénom", { exact: true }), "Inès")
    await click(p, p.getByRole("button", { name: "Vieux Rose" }))
    await click(p, p.getByRole("checkbox", { name: /J'ai vérifié/ }))
    await click(p, p.getByRole("button", { name: "Ajouter au panier" }))
    await expect(p).toHaveURL(/\/panier$/)
    await expect(p.locator("main")).toContainText("Prénom : Inès")
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "aucun débordement horizontal").toBe(true)
    await info.attach("écran mobile", { body: await p.screenshot(), contentType: "image/png" })
  } finally { await m.ctx.close() }
})

test("ERR-01 Aucune erreur JavaScript pendant la recette", async () => {
  expect(jsErrors).toEqual([])
})

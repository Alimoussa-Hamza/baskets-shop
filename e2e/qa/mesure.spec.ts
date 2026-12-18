import { expect, test, type BrowserContext, type Page, type Request } from "@playwright/test"
import { caption, click, newShopper, type } from "./outils"

// Mesure d'audience Matomo (SLZ-4, docs/qa/CAHIER-DE-TESTS.md section 9). Chaque requête vers Matomo est
// observée : aucune avant l'accord, plus aucune après son retrait. Avec MATOMO_TOKEN, on vérifie en plus dans
// Matomo (API Live) la visite enregistrée : pages sans paramètres, événements, commande.
// Prérequis : docker compose --profile matomo up -d ; NEXT_PUBLIC_MATOMO_URL et NEXT_PUBLIC_MATOMO_SITE_ID côté boutique.
const MATOMO = process.env.MATOMO_URL ?? "http://localhost:8090"
const TOKEN = process.env.MATOMO_TOKEN
const WIPES = "/cadeaux-naissance/accessoires-personnalises/lot-2-lingettes-lavables-coton"
const DUO = "/cadeaux-naissance/coffrets-naissance/coffret-duo-creche-bain-personnalise"

test.describe.configure({ mode: "serial" })

let ctx: BrowserContext, page: Page
const hits: string[] = []
const email = `mesure.${Date.now()}@example.com`
const tracked = (r: Request) => r.url().startsWith(MATOMO)
const sent = (re: RegExp) => hits.filter((u) => re.test(decodeURIComponent(u)))

test.beforeAll(async ({ browser }, info) => {
  const up = await fetch(`${MATOMO}/matomo.js`).then((r) => r.ok).catch(() => false)
  test.skip(!up, `Matomo injoignable sur ${MATOMO} : docker compose --profile matomo up -d`)
  ;({ ctx, page } = await newShopper(browser, { viewport: { width: 1440, height: 900 } }, info.project.outputDir + "/videos-mesure"))
  page.on("request", (r) => { if (tracked(r)) hits.push(r.url() + (r.postData() ? `?${r.postData()}` : "")) })
})
test.beforeEach(async ({}, info) => { await caption(page, info.title) })
test.afterAll(async () => { await ctx?.close() })

const live = async () => {
  const r = await fetch(`${MATOMO}/index.php`, { method: "POST", body: new URLSearchParams({ module: "API", method: "Live.getLastVisitsDetails", idSite: "1", period: "day", date: "today", filter_limit: "20", format: "json", token_auth: TOKEN! }) })
  return (await r.json()) as { actionDetails: { type: string; url?: string; eventCategory?: string; eventAction?: string; orderId?: string; revenue?: string }[] }[]
}

test("MES-01 Sans accord : aucune requête vers Matomo, aucun cookie de mesure", async () => {
  await page.goto("/")
  await click(page, page.getByRole("button", { name: "Tout refuser" }))
  await page.goto(`${DUO}?prenom=Jade`)
  await page.goto(WIPES)
  await click(page, page.getByRole("button", { name: "Ajouter au panier" }))
  await expect(page).toHaveURL(/\/panier$/)
  expect(hits, "requêtes Matomo sans accord").toEqual([])
  expect((await ctx.cookies()).filter((c) => /^_pk_|^mtm_/.test(c.name))).toEqual([])
})

test("MES-02 Avec accord : pages vues sans paramètres, événements de conversion et commande", async () => {
  await click(page, page.getByRole("contentinfo").getByRole("button", { name: "Gérer mes cookies" }))
  await page.getByLabel("Mesure d'audience").check()
  await click(page, page.getByRole("button", { name: "Enregistrer mes choix" }))
  await expect.poll(() => sent(/matomo\.js/).length).toBe(1)
  await expect.poll(() => sent(/matomo\.php/).length).toBeGreaterThan(0)

  // Page avec un prénom dans l'adresse : Matomo ne doit recevoir que le chemin
  await page.goto(`${DUO}?prenom=Jade`)
  await expect.poll(() => sent(/matomo\.php.*coffret-duo-creche-bain-personnalise/).length).toBeGreaterThan(0)
  expect(sent(/Jade/), "le prénom ne doit jamais partir chez Matomo").toEqual([])

  await page.goto(WIPES)
  await click(page, page.getByRole("button", { name: "Ajouter au panier" }))
  await expect(page).toHaveURL(/\/panier$/)
  await expect.poll(() => sent(/e_c=Panier.*e_a=Ajout/).length).toBe(1)

  await click(page, page.getByRole("link", { name: "Commander" }).or(page.getByRole("button", { name: "Commander" })).first())
  await expect.poll(() => sent(/e_c=Commande.*e_a=Début/).length).toBe(1)
  await type(page, page.getByLabel("Adresse e-mail"), email)
  await type(page, page.getByLabel("Prénom"), "Mesure")
  await type(page, page.getByLabel("Nom", { exact: true }), "Audience")
  await type(page, page.getByLabel("Adresse de livraison"), "1 cours Mirabeau")
  await type(page, page.getByLabel("Code postal"), "13100")
  await type(page, page.getByLabel("Ville"), "Aix-en-Provence")
  await type(page, page.getByLabel("Téléphone"), "06 12 34 56 78")
  await click(page, page.getByRole("button", { name: /continuer vers la livraison/i }))
  await click(page, page.getByRole("button", { name: /continuer vers le paiement/i }))
  await expect.poll(() => sent(/e_c=Commande.*e_a=Paiement/).length).toBe(1)
  const fake = page.getByRole("radio", { name: /Paiement factice/ })
  if (await fake.isVisible()) await click(page, fake)
  await click(page, page.getByRole("checkbox", { name: /conditions générales/i }).or(page.getByRole("checkbox").last()).first())
  await click(page, page.getByRole("button", { name: /commander avec obligation de paiement/i }))
  await expect(page).toHaveURL(/confirmation/, { timeout: 60_000 })
  const orderNo = (await page.locator("main").textContent())?.match(/n[°o]\s*(\d+)/i)?.[1] ?? ""
  await expect.poll(() => sent(new RegExp(`idgoal=0.*ec_id=${orderNo}|ec_id=${orderNo}.*idgoal=0`)).length).toBe(1)
  await expect.poll(() => sent(/e_c=Commande.*e_a=Confirmée/).length).toBe(1)

  // Aucune donnée personnelle dans ce qui part chez Matomo
  for (const secret of [email, "Mirabeau", "Audience", "06 12 34 56 78"]) expect(sent(new RegExp(secret.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))), secret).toEqual([])

  // Rechargement de la confirmation : la commande n'est pas renvoyée
  const before = sent(/ec_id=/).length
  await page.reload()
  await page.waitForTimeout(2500)
  expect(sent(/ec_id=/).length).toBe(before)

  test.skip(!TOKEN, "MATOMO_TOKEN non fourni : vérification côté Matomo sautée")
  await expect.poll(async () => (await live()).some((v) => v.actionDetails.some((a) => a.orderId === orderNo)), { timeout: 15_000 }).toBe(true)
  const visit = (await live()).find((v) => v.actionDetails.some((a) => a.orderId === orderNo))!
  const urls = visit.actionDetails.map((a) => a.url ?? "").filter(Boolean)
  expect(urls.some((u) => u.includes("?")), `adresses enregistrées sans paramètres : ${urls.join(" ")}`).toBe(false)
  expect(visit.actionDetails.filter((a) => a.type === "event").map((a) => `${a.eventCategory}/${a.eventAction}`))
    .toEqual(expect.arrayContaining(["Panier/Ajout", "Commande/Début", "Commande/Paiement", "Commande/Confirmée"]))
})

test("MES-03 Retrait de l'accord : cookies de mesure supprimés, plus aucune requête", async () => {
  await page.goto("/")
  await click(page, page.getByRole("contentinfo").getByRole("button", { name: "Gérer mes cookies" }))
  await page.getByLabel("Mesure d'audience").uncheck()
  await Promise.all([page.waitForEvent("load"), click(page, page.getByRole("button", { name: "Enregistrer mes choix" }))])
  expect((await ctx.cookies()).filter((c) => /^_pk_|^mtm_/.test(c.name))).toEqual([])
  const n = hits.length
  await page.goto(WIPES)
  await page.goto("/cadeaux-naissance")
  await page.waitForTimeout(1500)
  expect(hits.slice(n), "requêtes Matomo après retrait").toEqual([])
})

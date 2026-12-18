import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules, ProductStatus } from "@medusajs/framework/utils"
import {
  createApiKeysWorkflow,
  createRegionsWorkflow,
  createShippingProfilesWorkflow,
  createTaxRegionsWorkflow,
  updateStoresWorkflow,
  createProductCategoriesWorkflow,
  createProductsWorkflow,
  createShippingOptionsWorkflow,
  createStockLocationsWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
  updateProductVariantsWorkflow,
  updateProductsWorkflow,
} from "@medusajs/core-flows"
import { SUPPLIER_MODULE } from "../modules/supplier"
import type SupplierModuleService from "../modules/supplier/service"

// Boutique SILAZ (depuis le 12/12/2026 ; dépôt INPI / EUIPO à faire) : son canal de vente, sa clé publique, son dépôt.
// Produits faits sur commande par un atelier (bon de commande par e-mail) : pas de stock géré.
// Prix validés le 11/12/2026 (coffret 59,90 €, livraison offerte dès 70 €) ; DÉLAIS ET COMPOSITION PROVISOIRES,
// à remplacer par ceux de l'atelier retenu. Idempotent (relancer remet les prix à jour). Usage :
//   npx medusa exec ./src/scripts/seed-silaz.ts
// Autonome sur une base neuve (région France, TVA, prix TTC, profil de livraison). Refuse de tourner en production.

const CHANNEL = "SILAZ"
const LOCATION = "Atelier SILAZ (France)"
const KEY_TITLE = "silaz-local"
const FREE_SHIPPING_FROM = 70 // € TTC : coffret (59,90) + pochon (14,90) = livraison offerte
const SHIPPING_PRICE = 5.9
const COLORS = ["Beige Sable", "Vert Sauge", "Vieux Rose", "Bleu Orage"]
const SKU = (prefix: string, color: string) => `${prefix}-${color.split(" ")[1].normalize("NFD").replace(/\p{M}/gu, "").toUpperCase()}`
const TEXTILE = {
  delivery_days: "4 à 6", // fabrication + livraison, jours ouvrés (à confirmer avec l'atelier)
  composition: "100 % coton (à confirmer avec l'atelier)",
  care: "Lavage 40 °C, sur l'envers. Pas de sèche-linge. Repassage doux, jamais sur la broderie.",
  safety: "Sans cordon coulissant. Ne pas laisser un jeune enfant seul avec le pochon. Ne convient pas comme jouet.",
}

const PRODUCTS = [
  {
    handle: "coffret-duo-creche-bain-personnalise", title: "Duo Crèche & Bain — Cape + Pochon brodés", sku: "SZ-DUO", price: 59.9,
    subtitle: "Cape de bain à capuche et pochon assorti, brodés à son prénom",
    description: "Il y a les cadeaux que l'on range, et ceux que l'on garde. Ce duo en fait partie : une cape de bain à capuche, douce et enveloppante, pour l'envelopper tout chaud après le bain, et son pochon assorti pour ses petites affaires de crèche. Les deux sont brodés à son prénom, dans le petit motif et l'écriture que vous choisissez. Réalisés à la commande par notre atelier et présentés prêts à offrir.",
    personalization: { name: "required", motifs: ["ourson", "arc-en-ciel", "etoile", "prenom-seul"], fonts: ["douce", "classique"], gift_note: "optional" },
  },
  {
    handle: "pochon-supplementaire-personnalise", title: "Pochon supplémentaire personnalisé", sku: "SZ-POCHON", price: 14.9,
    subtitle: "Pour le doudou et les petites affaires de rechange",
    description: "Pour le doudou, la tétine ou les vêtements de rechange : un pochon assorti au coffret, brodé au même prénom, ou à celui d'un frère ou d'une sœur. Fermé par une glissière, sans cordon.",
    personalization: { name: "required", motifs: ["ourson", "arc-en-ciel", "etoile", "prenom-seul"], fonts: ["douce", "classique"], gift_note: "none" },
  },
]
const CARD = {
  handle: "carte-message-personnalisee", title: "Carte message personnalisée", sku: "SZ-CARTE", price: 3.9,
  subtitle: "Votre mot, glissé dans le colis",
  description: "Quelques mots de vous, imprimés sur une jolie carte et glissés dans le colis : pour que le cadeau arrive accompagné, même de loin. 140 caractères maximum.",
  personalization: { name: "none", motifs: [], fonts: [], gift_note: "required" },
}
// Article standard (non personnalisé, donc rétractable sous 14 jours). « Bio » seulement avec un certificat (GOTS…) de l'atelier.
const WIPES = {
  handle: "lot-2-lingettes-lavables-coton", title: "Lot de 2 lingettes lavables en coton", sku: "SZ-LINGETTES", price: 12.9,
  subtitle: "Pour une toilette toute en douceur",
  description: "Deux lingettes lavables assorties à la cape, pour une petite toilette toute en douceur. Lavables en machine. Article standard, sans broderie.",
}
type Seeded = { handle: string; title: string; sku: string; price: number; subtitle: string; description: string; personalization?: Record<string, unknown> }
const ALL: Seeded[] = [...PRODUCTS, CARD, WIPES]

export default async function seedSilaz({ container }: ExecArgs) {
  if (process.env.NODE_ENV === "production") throw new Error("Interdit en production")
  const log = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const salesChannels = container.resolve(Modules.SALES_CHANNEL)
  const fulfillment = container.resolve(Modules.FULFILLMENT)

  // --- Canal de vente : la marque des e-mails se lit dans ses métadonnées (lib/emails.ts, shopOf)
  const meta = {
    brand_name: CHANNEL,
    brand_color: "#3b2a22", // brun du logo (mot-symbole des e-mails)
    // brand_logo_url : https://<domaine>/brand/silaz-logo-email.png, à poser une fois le site en ligne
    legal_line: "[Raison sociale, SIRET et adresse à compléter avant le lancement]",
    contact_email: "", // à compléter (adresse au domaine de la marque)
  }
  // Les métadonnées ne se posent qu'en mise à jour (CreateSalesChannelDTO n'en a pas)
  const [found] = await salesChannels.listSalesChannels({ name: CHANNEL })
  const created = found ?? await salesChannels.createSalesChannels({ name: CHANNEL })
  const channel = await salesChannels.updateSalesChannels(created.id, { name: CHANNEL, description: "Cadeaux de naissance brodés au prénom", metadata: meta })

  // --- Socle (base neuve comprise) : euro, canal SILAZ par défaut (un produit créé dans l'admin y est rattaché),
  // région France avec ses moyens de paiement, TVA 20 %, prix affichés TTC, profil de livraison.
  const [store] = await container.resolve(Modules.STORE).listStores()
  await updateStoresWorkflow(container).run({
    input: { selector: { id: store.id }, update: { supported_currencies: [{ currency_code: "eur", is_default: true }], default_sales_channel_id: channel.id } },
  })
  const { data: existingRegions } = await query.graph({ entity: "region", fields: ["id"], filters: { name: "France" } })
  let regionId = existingRegions[0]?.id as string | undefined
  if (!regionId) {
    // Stripe seulement si ses clés sont configurées (sinon le fournisseur n'est pas chargé)
    const { result } = await createRegionsWorkflow(container).run({
      input: { regions: [{ name: "France", currency_code: "eur", countries: ["fr"], payment_providers: ["pp_system_default", ...(process.env.STRIPE_API_KEY ? ["pp_stripe_stripe"] : [])] }] },
    })
    regionId = result[0].id
  }
  // TVA : 20 % tant que le régime n'est pas tranché (en franchise art. 293 B, mettre le taux à 0 : ticket SLZ-13)
  if (!(await container.resolve(Modules.TAX).listTaxRegions({ country_code: "fr" })).length) {
    await createTaxRegionsWorkflow(container).run({ input: [{ country_code: "fr", provider_id: "tp_system", default_tax_rate: { rate: 20, code: "TVA20", name: "TVA 20 %" } }] })
  }
  // Prix TTC sur la devise ET sur la région (Medusa crée une préférence « hors taxe » liée à la région, qui
  // l'emporte sinon pour la livraison : 5,90 € devenait 7,08 €)
  const pricing = container.resolve(Modules.PRICING)
  for (const [attribute, value] of [["currency_code", "eur"], ["region_id", regionId]] as const) {
    const prefs = await pricing.listPricePreferences({ attribute, value })
    if (prefs.length) await pricing.updatePricePreferences(prefs[0].id, { is_tax_inclusive: true })
    else await pricing.createPricePreferences({ attribute, value, is_tax_inclusive: true })
  }
  if (!(await fulfillment.listShippingProfiles({ type: "default" })).length) {
    await createShippingProfilesWorkflow(container).run({ input: { data: [{ name: "Profil par défaut", type: "default" }] } })
  }

  // --- Livraison : dépôt « atelier » propre à la boutique, avec ses tarifs (offerte dès 70 €) ; le canal est
  // détaché de tout autre dépôt pour ne voir que ces tarifs.
  const regions = [{ id: regionId }]
  const { data: allLocs } = await query.graph({ entity: "stock_location", fields: ["id", "name", "sales_channels.id"] })
  for (const l of allLocs.filter((l) => l.name !== LOCATION && (l.sales_channels ?? []).some((c) => c?.id === channel.id))) {
    await linkSalesChannelsToStockLocationWorkflow(container).run({ input: { id: l.id, remove: [channel.id] } })
  }
  const loc = allLocs.find((l) => l.name === LOCATION)
  let locId = loc?.id
  if (!locId) {
    const { result } = await createStockLocationsWorkflow(container).run({ input: { locations: [{ name: LOCATION, address: { city: "Aix-en-Provence", country_code: "FR", address_1: "" } }] } })
    locId = result[0].id
    const link = container.resolve(ContainerRegistrationKeys.LINK)
    await link.create({ [Modules.STOCK_LOCATION]: { stock_location_id: locId }, [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" } })
    const fset = await fulfillment.createFulfillmentSets({
      name: "Livraison France (atelier)", type: "shipping",
      service_zones: [{ name: "France (atelier)", geo_zones: [{ country_code: "fr", type: "country" }] }],
    })
    await link.create({ [Modules.STOCK_LOCATION]: { stock_location_id: locId }, [Modules.FULFILLMENT]: { fulfillment_set_id: fset.id } })
    const [profile] = await fulfillment.listShippingProfiles({ type: "default" })
    const free = [{ attribute: "item_total", operator: "gte" as const, value: FREE_SHIPPING_FROM }]
    await createShippingOptionsWorkflow(container).run({
      input: [{
        name: "Livraison standard (Colissimo)", price_type: "flat", provider_id: "manual_manual",
        service_zone_id: fset.service_zones[0].id, shipping_profile_id: profile.id,
        type: { label: "Standard", description: "Fabrication + livraison : 4 à 6 jours ouvrés", code: "standard" },
        prices: [
          { currency_code: "eur", amount: SHIPPING_PRICE }, { region_id: regions[0].id, amount: SHIPPING_PRICE },
          { currency_code: "eur", amount: 0, rules: free }, { region_id: regions[0].id, amount: 0, rules: free },
        ],
        rules: [{ attribute: "enabled_in_store", value: "true", operator: "eq" }, { attribute: "is_return", value: "false", operator: "eq" }],
      }],
    })
  }
  if (!(loc?.sales_channels ?? []).some((c) => c?.id === channel.id)) {
    await linkSalesChannelsToStockLocationWorkflow(container).run({ input: { id: locId, add: [channel.id] } })
  }

  // --- Clé publique du site SILAZ (NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY de apps/storefront/.env)
  const { data: keys } = await query.graph({ entity: "api_key", fields: ["id", "token", "title"], filters: { title: KEY_TITLE } })
  const key = keys[0] ?? (await createApiKeysWorkflow(container).run({ input: { api_keys: [{ title: KEY_TITLE, type: "publishable", created_by: "" }] } })).result[0]
  await linkSalesChannelsToApiKeyWorkflow(container).run({ input: { id: key.id, add: [channel.id] } }).catch(() => undefined)

  // --- Catégories
  const wanted = [
    { handle: "coffrets-naissance", name: "Coffrets naissance" },
    { handle: "accessoires-personnalises", name: "Accessoires personnalisés" },
  ]
  const { data: cats } = await query.graph({ entity: "product_category", fields: ["id", "handle"], filters: { handle: wanted.map((w) => w.handle) } })
  const catIds = new Map(cats.map((c) => [c.handle, c.id]))
  const missing = wanted.filter((w) => !catIds.has(w.handle))
  if (missing.length) {
    const { result } = await createProductCategoriesWorkflow(container).run({ input: { product_categories: missing.map((m) => ({ ...m, is_active: true })) } })
    for (const c of result) catIds.set(c.handle, c.id)
  }
  const catId = (h: string) => catIds.get(h)!

  // --- Produits (fabriqués à la commande : stock non géré)
  const [profile] = await fulfillment.listShippingProfiles({ type: "default" })
  const { data: existing } = await query.graph({ entity: "product", fields: ["handle", "variants.id"], filters: { handle: ALL.map((p) => p.handle) } })
  const todo = ALL.filter((p) => !existing.some((e) => e.handle === p.handle))
  const colorsOf = (p: Seeded) => (p === CARD ? ["Unique"] : p === WIPES ? ["Blanc naturel"] : COLORS)
  if (todo.length) {
    await createProductsWorkflow(container).run({
      input: {
        products: todo.map((p) => ({
          title: p.title, handle: p.handle, subtitle: p.subtitle, description: p.description,
          status: ProductStatus.PUBLISHED, shipping_profile_id: profile.id, sales_channels: [{ id: channel.id }],
          category_ids: [catId(p === PRODUCTS[0] ? "coffrets-naissance" : "accessoires-personnalises")],
          metadata: {
            ...TEXTILE, ...(p === CARD ? { composition: "Carte papier", care: "", safety: "" } : {}),
            ...(p.personalization ? { personalization: p.personalization } : {}),
          },
          options: [{ title: "Couleur", values: colorsOf(p) }],
          variants: colorsOf(p).map((c) => ({
            title: c, sku: colorsOf(p).length > 1 ? SKU(p.sku, c) : p.sku, manage_inventory: false,
            options: { Couleur: c }, prices: [{ currency_code: "eur", amount: p.price }],
          })),
        })),
      },
    })
  }
  // Textes et prix remis à jour à chaque passage (produits déjà créés) ; l'adresse (handle) ne change pas
  for (const e of existing) {
    const p = ALL.find((x) => x.handle === e.handle)!
    await updateProductsWorkflow(container).run({ input: { selector: { handle: p.handle }, update: { title: p.title, subtitle: p.subtitle, description: p.description } } })
    const ids = (e.variants ?? []).map((v) => v!.id)
    if (ids.length) await updateProductVariantsWorkflow(container).run({ input: { selector: { id: ids }, update: { prices: [{ currency_code: "eur", amount: p.price }] } } })
  }

  // --- Atelier (bon de commande par e-mail, visible dans Mailpit en local)
  const svc: SupplierModuleService = container.resolve(SUPPLIER_MODULE)
  const name = "Atelier de broderie (provisoire)"
  const supplier = (await svc.listSuppliers({ name }))[0] ?? await svc.createSuppliers({
    name, country: "fr", email: "atelier.demo@example.com", lead_time_days: 4,
    written_agreement_ref: "PROVISOIRE – aucun accord signé",
  })
  const { data: variants } = await query.graph({ entity: "product_variant", fields: ["id", "sku", "product.handle"], filters: { sku: { $like: "SZ-%" } } })
  const linked = await svc.listSupplierVariants({ variant_id: variants.map((v) => v.id) }, { select: ["variant_id"] })
  const fresh = variants.filter((v) => !linked.some((l) => l.variant_id === v.id))
  if (fresh.length) await svc.createSupplierVariants(fresh.map((v) => ({ variant_id: v.id, supplier_id: supplier.id, sku: v.sku, cost_cents: null })))

  log.info(`${CHANNEL} : canal ${channel.id}, ${variants.length} variantes reliées à « ${name} ».`)
  log.info(`Clé publique du site SILAZ (NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY) : ${key.token}`)
}

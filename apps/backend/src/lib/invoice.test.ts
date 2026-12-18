import test from "node:test"
import assert from "node:assert/strict"
import { buildInvoice, invoiceNumber, parisYear, pdfText, renderInvoicePdf, sellerFromEnv, vatMention, type InvoiceOrder } from "./invoice.ts"

// Commande n° 248 telle que Medusa la renvoie (prix TTC, TVA 20 %, code NOEL10, livraison offerte)
const order: InvoiceOrder = {
  display_id: 248, created_at: "2026-12-17T23:17:07.332Z", currency_code: "eur", total: 82.44, discount_total: 9.16,
  items: [
    { title: "Carte message personnalisée", variant_title: "Unique", variant_sku: "SZ-CARTE", quantity: 1, unit_price: 3.9, total: 3.51, discount_total: 0.39, metadata: { personalized: true, gift_note: "Avec tout notre amour" }, tax_lines: [{ rate: 20 }] },
    { title: "Lot de 2 lingettes lavables en coton", variant_title: "Blanc naturel", variant_sku: "SZ-LINGETTES", quantity: 1, unit_price: 12.9, total: 11.61, discount_total: 1.29, tax_lines: [{ rate: 20 }] },
    { title: "Pochon supplémentaire personnalisé", variant_title: "Vert Sauge", variant_sku: "SZ-POCHON-SAUGE", quantity: 1, unit_price: 14.9, total: 13.41, discount_total: 1.49, metadata: { personalized: true, child_first_name: "Éléa", motif: "ourson", font_style: "douce" }, tax_lines: [{ rate: 20 }] },
    { title: "Duo Crèche & Bain — Cape + Pochon brodés", variant_title: "Vert Sauge", variant_sku: "SZ-DUO-SAUGE", quantity: 1, unit_price: 59.9, total: 53.910000000000004, discount_total: 5.989999999999999, metadata: { personalized: true, child_first_name: "Jean-Baptiste", motif: "etoile", font_style: "classique" }, tax_lines: [{ rate: 20 }] },
  ],
  shipping_methods: [{ name: "Livraison standard (Colissimo)", amount: 0, total: 0, tax_lines: [{ rate: 20 }] }],
  billing_address: { first_name: "Sarah", last_name: "Mobile", address_1: "12 rue Espariat", postal_code: "13100", city: "Aix-en-Provence", country_code: "fr" },
}
const seller = sellerFromEnv({ INVOICE_SELLER_NAME: "SILAZ SAS", INVOICE_SELLER_ADDRESS: "1 place Test | 13100 Aix-en-Provence", INVOICE_SELLER_SIRET: "123 456 789 00012", INVOICE_SELLER_VAT: "FR 12 123456789" })

test("numéro chronologique sur 6 chiffres, année de Paris (le 31/12 à 23 h 30 UTC est déjà l'an suivant)", () => {
  assert.equal(invoiceNumber(2026, 1), "SZ-2026-000001")
  assert.equal(invoiceNumber(2027, 123456), "SZ-2027-123456")
  assert.equal(parisYear(new Date("2026-12-31T23:30:00Z")), 2027)
})

test("vendeur : franchise, assujetti, ou à compléter (mention visible)", () => {
  assert.deepEqual(seller.vat, { mode: "assujetti", number: "FR12123456789" })
  assert.deepEqual(seller.address, ["1 place Test", "13100 Aix-en-Provence"])
  assert.equal(vatMention(sellerFromEnv({ INVOICE_SELLER_VAT: "franchise" })), "TVA non applicable, art. 293 B du CGI")
  const empty = sellerFromEnv({})
  assert.equal(empty.name, "[à compléter]"); assert.equal(empty.siret, "[à compléter]")
  assert.match(vatMention(empty)!, /à compléter/)
})

test("totaux : la facture retombe exactement sur le total payé, TVA 20 % cohérente", () => {
  const inv = buildInvoice(order, seller, "SZ-2026-000001", new Date("2026-12-18T10:00:00Z"))
  assert.equal(inv.totals.ttc, 82.44)
  assert.equal(inv.totals.vat, 13.74)
  assert.equal(inv.totals.ht, 68.7)
  assert.deepEqual(inv.vat, [{ rate: 20, base: 68.7, amount: 13.74 }])
  assert.equal(inv.totals.discount, 9.16)
  assert.equal(inv.lines.length, 5) // 4 articles + livraison
  assert.equal(inv.lines[3].total, 53.91)
})

test("lignes : personnalisation lisible, variante « Unique » masquée, client sans téléphone ni e-mail", () => {
  const inv = buildInvoice(order, seller, "SZ-2026-000001", new Date())
  assert.equal(inv.lines[0].description, "Carte message personnalisée")
  assert.match(inv.lines[3].detail!, /Jean-Baptiste/)
  assert.equal(inv.lines[1].detail, null)
  assert.deepEqual(inv.buyer, { name: "Sarah Mobile", address: ["12 rue Espariat", "13100 Aix-en-Provence", "France"] })
})

test("texte PDF : français et € conservés, autre alphabet ramené à sa lettre de base", () => {
  assert.equal(pdfText("Éléa, cœur, 59,90\u202f€"), "Éléa, cœur, 59,90 €")
  assert.equal(pdfText("Łukasz Đoković, Ştefan"), "Lukasz Dokovic, Stefan")
  assert.equal(pdfText("🙂"), "?")
})

test("PDF : document valide, titre au n° de facture", async () => {
  const pdf = await renderInvoicePdf(buildInvoice(order, seller, "SZ-2026-000042", new Date()), { compress: false })
  assert.equal(pdf.subarray(0, 5).toString(), "%PDF-")
  assert.ok(pdf.length > 2000)
  assert.ok(pdf.toString("latin1").includes("Facture SZ-2026-000042"), "titre du document")
})

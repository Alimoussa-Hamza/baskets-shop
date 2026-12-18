import test from "node:test"
import assert from "node:assert/strict"
import { contactAck, contactToShop, orderConfirmation, shipmentNotice, shopOf, trackUrl } from "./emails.ts"

test("adresse du site : métadonnée site_url du canal, sans barre finale ; rejet de toute autre forme", () => {
  assert.equal(shopOf({ metadata: { site_url: "https://silaz.fr/" } }).siteUrl, "https://silaz.fr")
  assert.equal(trackUrl(shopOf({ metadata: { site_url: "https://silaz.fr" } }), 248), "https://silaz.fr/suivi?commande=248")
  assert.notEqual(shopOf({ metadata: { site_url: "javascript:alert(1)" } }).siteUrl, "javascript:alert(1)")
})

const shop = shopOf({ metadata: { site_url: "https://silaz.fr" } })

test("confirmation : bouton et lien texte « Suivre ma commande »", () => {
  const m = orderConfirmation({ displayId: 248, items: [{ title: "Duo", quantity: 1, total: 59.9 }], shippingTotal: 0, taxTotal: 9.98, total: 59.9, shop })
  assert.match(m.html, /href="https:\/\/silaz\.fr\/suivi\?commande=248"[^>]*>Suivre ma commande</)
  assert.match(m.text, /Suivre ma commande : https:\/\/silaz\.fr\/suivi\?commande=248/)
})

test("expédition : lien de suivi présent ; sans adresse de site, aucun lien", () => {
  const m = shipmentNotice({ orderDisplayId: 248, trackingNumber: "6A1", items: [{ text: "1 × Duo" }], shop })
  assert.match(m.html, /suivi\?commande=248/)
  const none = shipmentNotice({ orderDisplayId: 248, trackingNumber: "6A1", items: [{ text: "1 × Duo" }], shop: { ...shop, siteUrl: null } })
  assert.doesNotMatch(none.html + none.text, /suivi\?commande/)
})

const msg = { name: "Léa <b>", email: "lea@example.com", subject: "commande" as const, orderDisplayId: 248, message: "Bonjour,\nle prénom est-il <i>modifiable</i> ?", receivedAt: new Date("2026-12-18T10:00:00Z") }

test("contact, boutique : sujet explicite, n° de commande, contenu échappé", () => {
  const m = contactToShop(msg)
  assert.equal(m.subject, "[Contact] Ma commande – commande n° 248 – Léa <b>")
  assert.match(m.html, /Léa &lt;b&gt;/)
  assert.match(m.html, /&lt;i&gt;modifiable&lt;\/i&gt;/)
  assert.doesNotMatch(m.html, /<i>modifiable/)
  assert.match(m.text, /Commande : n° 248/)
})

test("contact, accusé : délai annoncé et copie du message", () => {
  const m = contactAck({ ...msg, replyDelay: "sous 2 jours ouvrés" })
  assert.match(m.text, /nous vous répondons sous 2 jours ouvrés/)
  assert.match(m.text, /le prénom est-il/)
})

test("confirmation : mention de la facture jointe ; e-mail de facture", async () => {
  const { invoiceMail } = await import("./emails.ts")
  const m = orderConfirmation({ displayId: 248, items: [{ title: "Duo", quantity: 1, total: 59.9 }], shippingTotal: 0, taxTotal: 9.98, total: 59.9, shop, invoiceNumber: "SZ-2026-000001" })
  assert.match(m.text, /Votre facture SZ-2026-000001 est jointe/)
  assert.equal(invoiceMail({ number: "SZ-2026-000001", orderDisplayId: 248, shop }).subject, "Votre facture SZ-2026-000001 (commande n° 248)")
})

test("rappel de panier : prénom brodé, lien de reprise, désinscription, aucun pixel", async () => {
  const { cartReminder } = await import("./emails.ts")
  const m = cartReminder({ shop, items: [{ text: "Duo (Vert Sauge)", personalization: "Prénom : « Inès »" }], resumeUrl: "https://silaz.fr/panier/reprendre?c=abc", unsubscribeUrl: "https://silaz.fr/desabonnement?t=xyz" })
  assert.equal(m.subject, "Votre panier vous attend")
  assert.match(m.text, /personnalisations comprises/)
  assert.match(m.html, /Inès/)
  assert.match(m.html, /href="https:\/\/silaz\.fr\/panier\/reprendre\?c=abc"/)
  assert.match(m.html, /href="https:\/\/silaz\.fr\/desabonnement\?t=xyz"/)
  assert.doesNotMatch(m.html, /<img/)
})

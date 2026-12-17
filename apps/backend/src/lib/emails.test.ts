import test from "node:test"
import assert from "node:assert/strict"
import { orderConfirmation, shipmentNotice, shopOf, trackUrl } from "./emails.ts"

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

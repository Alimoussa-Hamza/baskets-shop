import test from "node:test"
import assert from "node:assert/strict"
import { computeTracking, trackingUrl } from "./order-tracking.ts"

const base = { created_at: "2026-12-18T09:00:00Z", supplierOrders: [], fulfillments: [] }
const done = (t: ReturnType<typeof computeTracking>) => t.steps.filter((s) => s.done).map((s) => s.key)

test("commande payée, pas encore transmise : reçue seulement", () => {
  const t = computeTracking({ ...base, supplierOrders: [{ status: "to_place" }] })
  assert.equal(t.state, "received")
  assert.deepEqual(done(t), ["received"])
  assert.equal(t.steps[0].date, "2026-12-18T09:00:00.000Z")
})

test("transmise à l'atelier : en broderie, avec la date de transmission", () => {
  const t = computeTracking({ ...base, supplierOrders: [{ status: "placed", placed_at: "2026-12-18T10:00:00Z" }] })
  assert.equal(t.state, "embroidery")
  assert.equal(t.steps[1].date, "2026-12-18T10:00:00.000Z")
})

test("expédiée : transporteur, numéro et lien de suivi", () => {
  const t = computeTracking({ ...base, supplierOrders: [{ status: "shipped", placed_at: "2026-12-18T10:00:00Z", shipped_at: "2026-12-21T08:00:00Z", carrier: "Colissimo", tracking_number: "6A123 456" }] })
  assert.equal(t.state, "shipped")
  assert.equal(t.partial, false)
  assert.deepEqual(t.shipments, [{ carrier: "Colissimo", tracking_number: "6A123 456", tracking_url: "https://www.laposte.fr/outils/suivre-vos-envois?code=6A123%20456" }])
})

test("deux colis, un seul parti : expédition partielle", () => {
  const t = computeTracking({ ...base, supplierOrders: [{ status: "shipped", tracking_number: "X1" }, { status: "placed" }] })
  assert.equal(t.state, "shipped")
  assert.equal(t.partial, true)
})

test("tous les colis livrés : livrée", () => {
  const t = computeTracking({ ...base, supplierOrders: [{ status: "delivered", tracking_number: "X1" }] })
  assert.equal(t.state, "delivered")
  assert.deepEqual(done(t), ["received", "embroidery", "shipped", "delivered"])
})

test("commande atelier annulée ignorée ; commande annulée signalée", () => {
  const t = computeTracking({ ...base, status: "canceled", supplierOrders: [{ status: "cancelled" }] })
  assert.equal(t.state, "canceled")
  assert.deepEqual(done(t), ["received"])
})

test("expédition Medusa standard prise en compte, lien seulement en https", () => {
  const t = computeTracking({ ...base, fulfillments: [{ created_at: "2026-12-19T09:00:00Z", shipped_at: "2026-12-20T09:00:00Z", delivered_at: "2026-12-22T09:00:00Z", labels: [{ tracking_number: "LP1", tracking_url: "javascript:alert(1)" }] }] })
  assert.equal(t.state, "delivered")
  assert.deepEqual(t.shipments, [{ carrier: null, tracking_number: "LP1", tracking_url: null }])
})

test("transporteur inconnu : pas de lien inventé", () => {
  assert.equal(trackingUrl("Coursier local", "123"), null)
  assert.equal(trackingUrl(null, "123"), null)
  assert.match(trackingUrl("Chronopost", "XY1")!, /chronopost\.fr.*XY1$/)
})

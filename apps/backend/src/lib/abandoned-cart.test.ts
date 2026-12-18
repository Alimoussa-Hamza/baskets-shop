import test from "node:test"
import assert from "node:assert/strict"
import { reminderBlocker, type ReminderCart } from "./reminder-rules.ts"

const now = new Date("2026-12-18T15:00:00Z"), h = (n: number) => new Date(now.getTime() - n * 3_600_000).toISOString()
const cart = (over: Partial<ReminderCart> = {}): ReminderCart => ({ id: "cart_1", email: "a@b.fr", created_at: h(5), updated_at: h(4), items: [{ title: "Duo", quantity: 1 }], ...over })
const ok = { now, optedOut: false, orderedSince: false }

test("panier avec e-mail, inactif depuis 4 h, jamais relancé : à relancer", () => {
  assert.equal(reminderBlocker(cart(), ok), null)
})

test("chaque condition bloque le rappel", () => {
  assert.equal(reminderBlocker(cart({ email: null }), ok), "sans-email")
  assert.equal(reminderBlocker(cart({ items: [] }), ok), "vide")
  assert.equal(reminderBlocker(cart({ completed_at: h(1) }), ok), "commandé")
  assert.equal(reminderBlocker(cart({ metadata: { reminder_sent_at: h(1) } }), ok), "déjà-relancé")
  assert.equal(reminderBlocker(cart({ updated_at: h(2) }), ok), "trop-récent")
  assert.equal(reminderBlocker(cart({ updated_at: h(49) }), ok), "trop-ancien")
  assert.equal(reminderBlocker(cart(), { ...ok, optedOut: true }), "désinscrit")
  assert.equal(reminderBlocker(cart(), { ...ok, orderedSince: true }), "commande-passée-ailleurs")
})

test("envoi immédiat (recette) : seul l'âge est ignoré", () => {
  assert.equal(reminderBlocker(cart({ updated_at: h(0) }), { ...ok, ignoreAge: true }), null)
  assert.equal(reminderBlocker(cart({ updated_at: h(0), metadata: { reminder_sent_at: h(0) } }), { ...ok, ignoreAge: true }), "déjà-relancé")
})

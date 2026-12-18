import test from "node:test"
import assert from "node:assert/strict"
import { readLink, signLink } from "./signed-link.ts"

const S = "s".repeat(32), now = new Date("2026-12-18T10:00:00Z")

test("lien relu pour son usage, refusé pour un autre usage, modifié ou expiré", () => {
  const t = signLink("cart-recovery", "cart_01ABC", S, now)
  assert.equal(readLink("cart-recovery", t, S, 7, now), "cart_01ABC")
  assert.equal(readLink("unsubscribe", t, S, 7, now), null)
  assert.equal(readLink("cart-recovery", t.replace(/.$/, (c) => (c === "A" ? "B" : "A")), S, 7, now), null)
  assert.equal(readLink("cart-recovery", t, S, 7, new Date("2026-12-26T10:00:00Z")), null)
  assert.equal(readLink("cart-recovery", t, "autre".repeat(8), 7, now), null)
})

test("adresse e-mail (désinscription) : accents et majuscules conservés", () => {
  const t = signLink("unsubscribe", "Élodie.Martin@exemple.fr", S, now)
  assert.equal(readLink("unsubscribe", t, S, 365, now), "Élodie.Martin@exemple.fr")
})

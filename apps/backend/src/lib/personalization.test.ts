import test from "node:test"
import assert from "node:assert/strict"
import { checkName, checkNote, describePersonalization, isPersonalized, readConfig, validatePersonalization } from "./personalization.ts"

const DUO = readConfig({ personalization: { name: "required", motifs: ["ourson", "etoile", "licorne-inconnue"], fonts: ["douce", "classique"], gift_note: "optional" } })!

test("prénoms acceptés : accents, composés, espace simple", () => {
  for (const ok of ["Léo", "Éléa", "Jean-Baptiste", "Anne Sophie", "Zoé", "Anaïs", "Maël", "Noël", "Chloé", "Œnone", "  Inès  "]) {
    assert.ok("value" in checkName(ok), ok)
  }
  assert.deepEqual(checkName("  Inès  "), { value: "Inès" })
  // forme décomposée (e + accent combinant) ramenée à la forme composée
  assert.deepEqual(checkName("Léo"), { value: "Léo" })
})

test("prénoms refusés : vide, trop court ou long, emoji, HTML, chiffres, séparateurs doublés", () => {
  for (const bad of ["", "   ", "L", "Maximilienne-Charlotte", "Léo 🐻", "<b>Léo</b>", "Léo2", "Jean--Paul", "Anne  Sophie", "-Léo", "Léo-", "Jean_Paul", "Léo\u0000", null, 42]) {
    assert.ok("error" in checkName(bad), String(bad))
  }
})

test("message cadeau : nettoyé, 140 caractères maximum, sans emoji ni chevrons", () => {
  assert.deepEqual(checkNote("  Bienvenue\n\tpetit   Léo !  ", false), { value: "Bienvenue petit Léo !" })
  assert.deepEqual(checkNote("", false), {})
  assert.ok("error" in checkNote("", true))
  assert.ok("value" in checkNote("a".repeat(140), false))
  assert.ok("error" in checkNote("a".repeat(141), false))
  assert.ok("error" in checkNote("Bisous ❤️", false))
  assert.ok("error" in checkNote("<script>", false))
})

test("configuration produit : identifiants inconnus ignorés, valeurs par défaut prudentes", () => {
  assert.deepEqual(DUO.motifs, ["ourson", "etoile"])
  assert.equal(readConfig({}), null)
  assert.equal(readConfig(null), null)
  assert.deepEqual(readConfig({ personalization: {} }), { name: "none", motifs: [], fonts: [], gift_note: "none" })
})

test("validation complète : valeurs par défaut, refus d'un motif hors liste, personalized forcé", () => {
  const r = validatePersonalization({ child_first_name: "Léo", personalized: false } as never, DUO)
  assert.deepEqual(r, { ok: true, value: { personalized: true, child_first_name: "Léo", motif: "ourson", font_style: "douce" } })

  const bad = validatePersonalization({ child_first_name: "🐻", motif: "licorne-inconnue", font_style: "comic", gift_note: "x".repeat(200) }, DUO)
  assert.equal(bad.ok, false)
  assert.deepEqual(Object.keys((bad as { errors: object }).errors).sort(), ["child_first_name", "font_style", "gift_note", "motif"])

  // Carte message seule : pas de prénom, message obligatoire
  const card = readConfig({ personalization: { name: "none", gift_note: "required" } })!
  assert.equal(validatePersonalization({}, card).ok, false)
  assert.deepEqual(validatePersonalization({ child_first_name: "ignoré", gift_note: "Joyeuse naissance" }, card),
    { ok: true, value: { personalized: true, gift_note: "Joyeuse naissance" } })
})

test("résumé identique partout et détection de l'exception L221-28", () => {
  const meta = { personalized: true, child_first_name: "Jean-Baptiste", motif: "etoile", font_style: "classique", gift_note: "Bienvenue" }
  assert.equal(describePersonalization(meta), "Prénom : « Jean-Baptiste » · motif Étoile · police Classique · message : « Bienvenue »")
  assert.equal(isPersonalized(meta), true)
  assert.equal(isPersonalized({ personalized: "true" }), false)
  assert.equal(describePersonalization({ child_first_name: "Léo" }), null)
})

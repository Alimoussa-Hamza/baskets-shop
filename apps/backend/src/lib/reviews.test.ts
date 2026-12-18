import test from "node:test"
import assert from "node:assert/strict"
import { checkReview, ratingSummary, readReviewToken, reviewToken, suggestedAuthor } from "./reviews.ts"

const SECRET = "x".repeat(32), ORDER = "order_01MA34Q2M3WX4VK565VQ75D807"

test("lien d'invitation : relu tel quel, refusé s'il est modifié, signé avec un autre secret ou expiré", () => {
  const t0 = new Date("2026-12-18T10:00:00Z")
  const tok = reviewToken(ORDER, SECRET, t0)
  assert.deepEqual(readReviewToken(tok, SECRET, t0), { orderId: ORDER })
  assert.equal(readReviewToken(tok, "y".repeat(32), t0), null)
  const [id, ts, sig] = tok.split(".")
  assert.equal(readReviewToken(`${Buffer.from("order_AUTRE").toString("base64url")}.${ts}.${sig}`, SECRET, t0), null)
  assert.equal(readReviewToken(`${id}.${ts}.${sig.slice(0, -2)}xx`, SECRET, t0), null)
  assert.ok(readReviewToken(tok, SECRET, new Date("2027-03-17T10:00:00Z"))) // 89 jours
  assert.equal(readReviewToken(tok, SECRET, new Date("2027-03-19T10:00:00Z")), null) // 91 jours
  assert.equal(readReviewToken("n.importe.quoi", SECRET), null)
})

test("saisie : note entière de 1 à 5, texte de 10 à 1000 caractères, nom affiché obligatoire", () => {
  assert.equal(checkReview({ rating: 0, body: "Très joli coffret", author_name: "Sarah M." }).ok, false)
  assert.equal(checkReview({ rating: 4.5, body: "Très joli coffret", author_name: "Sarah M." }).ok, false)
  assert.equal(checkReview({ rating: 5, body: "Bien", author_name: "Sarah M." }).ok, false)
  assert.equal(checkReview({ rating: 5, body: "Très joli coffret", author_name: " " }).ok, false)
  assert.deepEqual(checkReview({ rating: 5, title: "  ", body: "  Très joli\u0007 coffret\n\n\n\nmerci  ", author_name: "  Sarah   M. " }),
    { ok: true, value: { rating: 5, title: null, body: "Très joli coffret\n\nmerci", author_name: "Sarah M." } })
})

test("nom proposé : prénom et initiale ; moyenne arrondie au dixième", () => {
  assert.equal(suggestedAuthor("Sarah", "mobile"), "Sarah M.")
  assert.equal(suggestedAuthor("Sarah", null), "Sarah")
  assert.equal(suggestedAuthor(null, "Mobile"), "")
  assert.equal(ratingSummary([]), null)
  assert.deepEqual(ratingSummary([5, 4, 4]), { average: 4.3, count: 3 })
})

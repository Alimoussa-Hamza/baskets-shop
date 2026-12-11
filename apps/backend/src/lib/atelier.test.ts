import test from "node:test"
import assert from "node:assert/strict"
import { atelierCsv, atelierHtml, csvCell, type AtelierSheet } from "./atelier.ts"

const sheet: AtelierSheet = {
  reference: "spo_1", orderDisplayId: 12, createdAt: new Date("2026-12-11T10:00:00Z"), status: "À préparer", supplier: "Atelier",
  shipTo: ["Marie Dupont", "1 rue des Lilas", "13100 Aix-en-Provence"],
  lines: [
    { quantity: 1, title: "Coffret Duo", color: "Vert Sauge", sku: "DA-DUO-SAUGE", child_first_name: "Jean-Baptiste", motif: "Ourson", font_style: "Douce (manuscrite)", gift_note: "=Bienvenue; \"petit\" bout" },
    { quantity: 1, title: "Coffret Duo", color: "Vert Sauge", sku: "DA-DUO-SAUGE", child_first_name: "Éléa", motif: "Étoile", font_style: "Classique", gift_note: null },
  ],
}

test("CSV : BOM, séparateur ;, accents intacts, une ligne par prénom", () => {
  const csv = atelierCsv([sheet])
  assert.ok(csv.startsWith("﻿Commande;"))
  const rows = csv.trim().split("\r\n")
  assert.equal(rows.length, 3)
  assert.ok(rows[1].includes(";Jean-Baptiste;"))
  assert.ok(rows[2].includes(";Éléa;"))
})

test("CSV : formules neutralisées et guillemets échappés", () => {
  assert.equal(csvCell("=HYPERLINK(1)"), "'=HYPERLINK(1)")
  assert.equal(csvCell("-1"), "'-1")
  assert.equal(csvCell('a;"b"'), '"a;""b"""')
  assert.equal(csvCell(null), "")
  assert.ok(atelierCsv([sheet]).includes(`"'=Bienvenue; ""petit"" bout"`))
})

test("fiche imprimable : prénom en grand, texte échappé", () => {
  const html = atelierHtml([{ ...sheet, lines: [{ ...sheet.lines[0], child_first_name: "<script>x</script>" }] }], "Douceur d'Atelier")
  assert.ok(html.includes("&lt;script&gt;x&lt;/script&gt;"))
  assert.ok(!html.includes("<script>x"))
  assert.ok(atelierHtml([sheet], "Douceur d'Atelier").includes('<div class="name">Jean-Baptiste</div>'))
})

test("fiche imprimable : article standard en simple ligne, sans case d'orthographe", () => {
  const std = { quantity: 1, title: "Lot de 2 lingettes", color: "Blanc naturel", sku: "DA-LINGETTES", child_first_name: null, motif: null, font_style: null, gift_note: null }
  const html = atelierHtml([{ ...sheet, lines: [sheet.lines[1], std] }], "Douceur d'Atelier")
  assert.ok(html.includes('<p class="plain">1 × Lot de 2 lingettes (Blanc naturel)'))
  assert.equal(html.split("Orthographe vérifiée").length - 1, 1) // seulement pour Éléa
  assert.ok(!html.includes("Sans prénom"))
})

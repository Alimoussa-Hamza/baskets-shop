// Génère les tracés vectoriels du logo SILAZ (lettres converties en contours, indépendantes des polices installées).
// Usage : node build-logo.cjs <dossier des dépendances> <dossier de sortie>
const fs = require("fs")
const path = require("path")
const [deps, out] = process.argv.slice(2)
const opentype = require(path.join(deps, "node_modules/opentype.js"))
const fontDir = path.join(deps, "node_modules/@fontsource/cormorant-garamond/files")
const load = (f) => { const b = fs.readFileSync(path.join(fontDir, f)); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)) }
const roman = load("cormorant-garamond-latin-500-normal.woff")
const semibold = load("cormorant-garamond-latin-600-normal.woff")
const italic = load("cormorant-garamond-latin-500-italic.woff")

/** Texte en tracés, avec interlettrage (tracking en fraction de la taille). Renvoie d, largeur et boîte. */
function word(font, text, size, tracking, x0 = 0, y0 = 0) {
  let x = x0
  const parts = []
  const box = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity }
  const chars = [...text]
  chars.forEach((c, i) => {
    const g = font.charToGlyph(c)
    const p = g.getPath(x, y0, size)
    const b = p.getBoundingBox()
    if (c !== " ") { box.x1 = Math.min(box.x1, b.x1); box.y1 = Math.min(box.y1, b.y1); box.x2 = Math.max(box.x2, b.x2); box.y2 = Math.max(box.y2, b.y2) }
    parts.push(p.toPathData(2))
    x += (g.advanceWidth / font.unitsPerEm) * size + (i < chars.length - 1 ? tracking * size : 0)
  })
  return { d: parts.join(" "), width: x - x0, box }
}

// Mot-symbole : capitales Cormorant Garamond 500, interlettrage large (registre du linge fin)
const W = word(roman, "SILAZ", 100, 0.3)
// Monogramme : S italique
const S = word(italic, "S", 100, 0)
// Signature « maison de naissance » en italique
const T = word(italic, "maison de naissance", 100, 0.02)

const r2 = (n) => Math.round(n * 100) / 100
const data = {
  wordmark: { d: W.d, box: W.box },
  monoS: { d: S.d, box: S.box },
  tagline: { d: T.d, box: T.box },
}
fs.writeFileSync(path.join(out, "glyphs.json"), JSON.stringify(data))
console.log("mot-symbole", r2(W.box.x2 - W.box.x1), "x", r2(W.box.y2 - W.box.y1), "| S", r2(S.box.x2 - S.box.x1), "x", r2(S.box.y2 - S.box.y1), "| signature", r2(T.box.x2 - T.box.x1))

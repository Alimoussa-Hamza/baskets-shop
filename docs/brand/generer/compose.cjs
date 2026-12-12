// Assemble les déclinaisons du logo SILAZ à partir des tracés (glyphs.json) : SVG pour l'atelier et l'impression,
// et module TypeScript pour le site. Usage : node compose.cjs <glyphs.json> <dossier SVG> <fichier .ts>
const fs = require("fs")
const path = require("path")
const [glyphsFile, svgDir, tsFile] = process.argv.slice(2)
const G = JSON.parse(fs.readFileSync(glyphsFile, "utf8"))
const r = (n) => Math.round(n * 100) / 100

const INK = "#3b2a22", TERRE = "#9a4a2c", ECRU = "#f6f1e7"

// Monogramme : arche fine (fenêtre, berceau, maison), S italique au centre, point de broderie à la base
const MONO = { w: 64, h: 88 }
const arch = "M2 86V32A30 30 0 0 1 62 32V86"
const sScale = 40 / (G.monoS.box.y2 - G.monoS.box.y1)
const sCx = (G.monoS.box.x1 + G.monoS.box.x2) / 2, sCy = (G.monoS.box.y1 + G.monoS.box.y2) / 2
const sTransform = `translate(${r(32 - sCx * sScale)} ${r(54 - sCy * sScale)}) scale(${r(sScale * 1000) / 1000})`

function monogram(ink, accent, x = 0, y = 0) {
  return `<g transform="translate(${x} ${y})">
  <path d="${arch}" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M8 86H56" fill="none" stroke="${accent}" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="3.2 4"/>
  <path transform="${sTransform}" d="${G.monoS.d}" fill="${ink}"/>
</g>`
}
function wordmark(ink, x, y, capH) {
  const b = G.wordmark.box, s = capH / (b.y2 - b.y1)
  return { svg: `<path transform="translate(${r(x - b.x1 * s)} ${r(y - b.y1 * s)}) scale(${r(s * 10000) / 10000})" d="${G.wordmark.d}" fill="${ink}"/>`, w: (b.x2 - b.x1) * s }
}
function tagline(ink, x, y, width) {
  const b = G.tagline.box, s = width / (b.x2 - b.x1)
  return { svg: `<path transform="translate(${r(x - b.x1 * s)} ${r(y - b.y1 * s)}) scale(${r(s * 10000) / 10000})" d="${G.tagline.d}" fill="${ink}"/>`, h: (b.y2 - b.y1) * s }
}
const svg = (w, h, body, title) => `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r(w)} ${r(h)}" width="${r(w)}" height="${r(h)}" role="img" aria-label="${title}">
<title>${title}</title>
${body}
</svg>
`

// 1. Horizontal (en-tête, pied de page) : monogramme + mot-symbole
function horizontal(ink, accent) {
  const capH = 30, gap = 24
  const wm = wordmark(ink, MONO.w + gap, 48 - capH / 2 + 2, capH)
  return { w: MONO.w + gap + wm.w, h: MONO.h, body: monogram(ink, accent) + "\n" + wm.svg }
}
// 2. Empilé (supports de marque, coffret) : monogramme, mot-symbole, signature
function stacked(ink, accent) {
  const capH = 40
  const b = G.wordmark.box, wmW = (b.x2 - b.x1) * capH / (b.y2 - b.y1)
  const W = Math.max(wmW, 180) + 8
  const parts = [monogram(ink, accent, (W - MONO.w) / 2, 0)]
  const wm = wordmark(ink, (W - wmW) / 2, MONO.h + 22, capH)
  parts.push(wm.svg)
  const tW = 150
  const t = tagline(accent, (W - tW) / 2, MONO.h + 22 + capH + 16, tW)
  parts.push(t.svg)
  return { w: W, h: MONO.h + 22 + capH + 16 + t.h + 2, body: parts.join("\n") }
}

const variants = {
  couleur: [INK, TERRE], monochrome: [INK, INK], ecru: [ECRU, ECRU], "terre-cuite": [TERRE, TERRE],
}
fs.mkdirSync(svgDir, { recursive: true })
for (const [name, [ink, accent]] of Object.entries(variants)) {
  const h = horizontal(ink, accent); fs.writeFileSync(path.join(svgDir, `silaz-logo-${name}.svg`), svg(h.w, h.h, h.body, "SILAZ"))
  const s = stacked(ink, accent); fs.writeFileSync(path.join(svgDir, `silaz-logo-empile-${name}.svg`), svg(s.w, s.h, s.body, "SILAZ, maison de naissance"))
  fs.writeFileSync(path.join(svgDir, `silaz-monogramme-${name}.svg`), svg(MONO.w, MONO.h, monogram(ink, accent), "SILAZ"))
}

// Module du site : mêmes tracés, couleurs via currentColor et la variable de la terre cuite
const wb = G.wordmark.box
const ts = `// Tracés du logo SILAZ (fichier généré : lettres Cormorant Garamond, licence OFL, converties en contours).
// Source et règles d'usage : docs/brand/LOGO-SILAZ.md ; fichiers SVG : public/brand/.
export const MONOGRAM = {
  width: ${MONO.w},
  height: ${MONO.h},
  arch: "${arch}",
  stitch: "M8 86H56",
  s: { transform: "${sTransform}", d: "${G.monoS.d}" },
}
export const WORDMARK = {
  box: { x: ${r(wb.x1)}, y: ${r(wb.y1)}, width: ${r(wb.x2 - wb.x1)}, height: ${r(wb.y2 - wb.y1)} },
  d: "${G.wordmark.d}",
}
`
fs.writeFileSync(tsFile, ts)
console.log("ok", Object.keys(variants).length * 3, "SVG")

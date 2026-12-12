import { MONOGRAM, WORDMARK } from "./logo-paths"

// Logo SILAZ : monogramme (arche fine, S italique, point de broderie à la base) et mot-symbole en capitales
// Garamond espacées. Tracés vectoriels (pas de police) : identiques au site, aux SVG de l'atelier et à l'impression.
// Couleurs : currentColor pour le trait et les lettres, terre cuite pour le point de broderie.

export function Monogram({ className, stroke = 1.8, accent = "var(--color-terre, #b5603d)" }: { className?: string; stroke?: number; accent?: string }) {
  return (
    <svg viewBox={`0 0 ${MONOGRAM.width} ${MONOGRAM.height}`} className={className} aria-hidden="true">
      <path d={MONOGRAM.arch} fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" />
      <path d={MONOGRAM.stitch} fill="none" stroke={accent} strokeWidth={stroke} strokeLinecap="round" strokeDasharray="3.2 4" />
      <path transform={MONOGRAM.s.transform} d={MONOGRAM.s.d} fill="currentColor" />
    </svg>
  )
}

// Proportions du logo horizontal (mêmes que public/brand/silaz-logo-*.svg) : monogramme, espace, mot-symbole
const CAP = 30, GAP = 24
const scale = CAP / WORDMARK.box.height
const WIDTH = MONOGRAM.width + GAP + WORDMARK.box.width * scale

export function Logo({ name, className = "h-10 w-auto" }: { name: string; className?: string }) {
  return (
    <svg viewBox={`0 0 ${WIDTH.toFixed(2)} ${MONOGRAM.height}`} className={className} role="img" aria-label={name}>
      <path d={MONOGRAM.arch} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" />
      <path d={MONOGRAM.stitch} fill="none" stroke="var(--color-terre, #b5603d)" strokeWidth={1.8} strokeLinecap="round" strokeDasharray="3.2 4" />
      <path transform={MONOGRAM.s.transform} d={MONOGRAM.s.d} fill="currentColor" />
      <path transform={`translate(${(MONOGRAM.width + GAP - WORDMARK.box.x * scale).toFixed(2)} ${(48 - CAP / 2 + 2 - WORDMARK.box.y * scale).toFixed(2)}) scale(${scale.toFixed(4)})`}
        d={WORDMARK.d} fill="currentColor" />
    </svg>
  )
}

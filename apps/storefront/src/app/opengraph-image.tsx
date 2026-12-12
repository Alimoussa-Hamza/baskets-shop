import { ImageResponse } from "next/og"
import { SITE_NAME, TAGLINE } from "@/lib/site"
import { BRAND } from "@/lib/brand"
import { MONOGRAM, WORDMARK } from "@/components/logo-paths"

// Image de partage par défaut (réseaux sociaux, messageries). Les fiches produit avec photo utilisent leur propre image.
export const alt = `${SITE_NAME} – ${TAGLINE}`
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

// Logo empilé (monogramme, mot-symbole) et signature, centrés sur l'écru
export default function Image() {
  const s = 84 / WORDMARK.box.height
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: BRAND.og.background, color: BRAND.og.text }}>
        <svg width="96" height="132" viewBox={`-1 -1 ${MONOGRAM.width + 2} ${MONOGRAM.height + 2}`}>
          <path d={MONOGRAM.arch} fill="none" stroke="#3b2a22" strokeWidth="1.8" strokeLinecap="round" />
          <path d={MONOGRAM.stitch} fill="none" stroke="#9a4a2c" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="3.2 4" />
          <path transform={MONOGRAM.s.transform} d={MONOGRAM.s.d} fill="#3b2a22" />
        </svg>
        <svg style={{ marginTop: 36 }} width={Math.round(WORDMARK.box.width * s)} height={84} viewBox={`${WORDMARK.box.x} ${WORDMARK.box.y} ${WORDMARK.box.width} ${WORDMARK.box.height}`}>
          <path d={WORDMARK.d} fill="#3b2a22" />
        </svg>
        <div style={{ display: "flex", marginTop: 36, fontSize: 34, color: BRAND.og.accent }}>{TAGLINE}</div>
      </div>
    ),
    size,
  )
}

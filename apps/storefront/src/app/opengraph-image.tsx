import { ImageResponse } from "next/og"
import { SITE_NAME, TAGLINE } from "@/lib/site"
import { BRAND } from "@/lib/brand"

// Image de partage par défaut (réseaux sociaux, messageries). Les fiches produit avec photo utilisent leur propre image.
export const alt = `${SITE_NAME} – ${TAGLINE}`
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: BRAND.og.background, color: BRAND.og.text }}>
        <div style={{ display: "flex", fontSize: 96, fontWeight: 700 }}>{SITE_NAME}{BRAND.id === "sneakr" && <span style={{ color: BRAND.og.accent }}>.</span>}</div>
        <div style={{ display: "flex", marginTop: 24, fontSize: 44, opacity: 0.85 }}>{TAGLINE}</div>
        <div style={{ display: "flex", marginTop: 48, fontSize: 30, color: BRAND.og.accent }}>{BRAND.og.line}</div>
      </div>
    ),
    size,
  )
}

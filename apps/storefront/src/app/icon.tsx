import { ImageResponse } from "next/og"
import { BRAND } from "@/lib/brand"

// Icône d'onglet : monogramme NELOMA (N d'un seul fil dans un cercle piqué), ou initiale de l'ancienne boutique.
export const size = { width: 64, height: 64 }
export const contentType = "image/png"

export default function Icon() {
  if (BRAND.id === "sneakr") {
    return new ImageResponse(
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#111111", color: "#ffffff", fontSize: 40, fontWeight: 700 }}>S</div>,
      size,
    )
  }
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#f6f1e7", borderRadius: 14 }}>
        <svg width="56" height="56" viewBox="0 0 40 40">
          <circle cx="20" cy="20" r="18.4" fill="none" stroke="#b5603d" strokeWidth="1.8" strokeDasharray="2.2 2.6" strokeLinecap="round" />
          <path d="M13.5 27.5V12.5L26.5 27.5V12.5" fill="none" stroke="#9a4a2c" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    ),
    size,
  )
}

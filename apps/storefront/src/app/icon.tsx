import { ImageResponse } from "next/og"
import { BRAND } from "@/lib/brand"

// Icône d'onglet : monogramme SILAZ (S d'un seul fil dans un cercle piqué), ou initiale de l'ancienne boutique.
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
          <path d="M25.6 14.4C24.4 12.8 22.4 11.9 20 11.9C16.9 11.9 14.6 13.6 14.6 16C14.6 18.6 17.1 19.5 20.1 20.2C23.3 20.9 25.8 21.9 25.8 24.6C25.8 27.1 23.3 28.9 20.1 28.9C17.5 28.9 15.3 27.9 14 26.1" fill="none" stroke="#9a4a2c" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    ),
    size,
  )
}

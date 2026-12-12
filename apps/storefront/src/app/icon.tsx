import { ImageResponse } from "next/og"
import { MONOGRAM } from "@/components/logo-paths"

// Icône d'onglet : monogramme SILAZ (arche, S italique, point de broderie), trait épaissi pour rester lisible à 16 px.
export const size = { width: 64, height: 64 }
export const contentType = "image/png"

export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#f6f1e7", borderRadius: 14 }}>
        <svg width="42" height="58" viewBox={`-3 -3 ${MONOGRAM.width + 6} ${MONOGRAM.height + 6}`}>
          <path d={MONOGRAM.arch} fill="none" stroke="#3b2a22" strokeWidth="5" strokeLinecap="round" />
          <path d={MONOGRAM.stitch} fill="none" stroke="#9a4a2c" strokeWidth="5" strokeLinecap="round" strokeDasharray="6 6" />
          <path transform={MONOGRAM.s.transform} d={MONOGRAM.s.d} fill="#3b2a22" />
        </svg>
      </div>
    ),
    size,
  )
}

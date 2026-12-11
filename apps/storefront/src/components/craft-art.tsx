import { fabricOf } from "@/lib/personalization"

// Illustration des articles Douceur d'Atelier tant que les photos d'échantillons n'existent pas, et aperçu de
// la personnalisation : prénom et motif « brodés » sur la capuche de la cape et sur le pochon.
// Aperçu indicatif : la mise en page réelle est ajustée par l'atelier pour la broderie.

export type ArtKind = "duo" | "pochon" | "carte" | "lingettes"

export const artKindOf = (handle?: string | null): ArtKind =>
  handle?.includes("pochon") ? "pochon" : handle?.includes("carte") ? "carte" : handle?.includes("lingette") ? "lingettes" : "duo"

const FONT_FAMILY: Record<string, string> = { douce: "Pacifico, cursive", classique: "'Young Serif', Georgia, serif" }

function Motif({ id, x, y, s, color }: { id?: string; x: number; y: number; s: number; color: string }) {
  const common = { fill: "none", stroke: color, strokeWidth: 2.4 / s, strokeLinecap: "round" as const, strokeLinejoin: "round" as const }
  if (id === "ourson") return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx="-9" cy="-9" r="4.6" {...common} /><circle cx="9" cy="-9" r="4.6" {...common} />
      <circle cx="0" cy="0" r="11" {...common} /><ellipse cx="0" cy="4.5" rx="4.4" ry="3.3" {...common} />
      <circle cx="-4" cy="-2.5" r="0.9" fill={color} /><circle cx="4" cy="-2.5" r="0.9" fill={color} />
    </g>)
  if (id === "arc-en-ciel") return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {[14, 10, 6].map((r) => <path key={r} d={`M ${-r} 7 A ${r} ${r} 0 0 1 ${r} 7`} {...common} />)}
    </g>)
  if (id === "etoile") {
    const pts = Array.from({ length: 10 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 5
      const r = i % 2 ? 5.5 : 13
      return `${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`
    }).join(" ")
    return <g transform={`translate(${x} ${y}) scale(${s})`}><polygon points={pts} {...common} /></g>
  }
  return null
}

/** Prénom brodé, réduit pour tenir dans `width`. */
function Stitched({ name, x, y, width, max, font, color }: { name: string; x: number; y: number; width: number; max: number; font?: string; color: string }) {
  if (!name) return null
  const factor = font === "classique" ? 0.62 : 0.66
  const size = Math.max(12, Math.min(max, width / Math.max(1, [...name].length * factor)))
  const family = FONT_FAMILY[font ?? "douce"] ?? FONT_FAMILY.douce
  // Relief de la broderie : une ombre décalée sous le fil (pas de filtre SVG, donc pas d'identifiant en double)
  return (
    <g fontFamily={family} fontSize={size} textAnchor="middle">
      <text x={x} y={y + 1.4} fill="#000" fillOpacity={0.22}>{name}</text>
      <text x={x} y={y} fill={color} stroke={color} strokeWidth={0.5}>{name}</text>
    </g>
  )
}

export function CraftArt({ kind = "duo", color, name = "", motif, font, className, label }: {
  kind?: ArtKind; color?: string | null; name?: string; motif?: string; font?: string; className?: string; label?: string
}) {
  const f = fabricOf(color)
  const stitch = { fill: "none", stroke: f.thread, strokeOpacity: 0.35, strokeWidth: 1.6, strokeDasharray: "5 5" }
  const showMotif = motif && motif !== "prenom-seul"
  return (
    <svg viewBox="0 0 480 480" className={className} role="img" aria-label={label ?? "Illustration de l'article"}>
      {kind === "duo" && <>
        {/* Cape posée à plat, capuche en haut */}
        <polygon points="200,60 360,220 200,380 40,220" fill={f.fabric} stroke={f.fabric} strokeWidth="26" strokeLinejoin="round" />
        <polygon points="200,82 338,220 200,358 62,220" {...stitch} />
        <polygon points="200,60 312,172 88,172" fill={f.shade} stroke={f.shade} strokeWidth="18" strokeLinejoin="round" />
        <line x1="84" y1="178" x2="316" y2="178" {...stitch} strokeOpacity={0.5} />
        {showMotif && <Motif id={motif} x={200} y={112} s={1.35} color={f.thread} />}
        <Stitched name={name} x={200} y={showMotif ? 160 : 150} width={170} max={34} font={font} color={f.thread} />
        {/* Pochon assorti, fermeture à glissière (pas de cordon) */}
        <g transform="rotate(5 345 335)">
          <rect x="270" y="250" width="150" height="170" rx="16" fill={f.fabric} stroke={f.shade} strokeWidth="2" />
          <line x1="282" y1="272" x2="408" y2="272" stroke={f.thread} strokeOpacity="0.45" strokeWidth="3" strokeDasharray="2 3" />
          <rect x="392" y="266" width="10" height="16" rx="3" fill={f.thread} fillOpacity="0.55" />
          <rect x="280" y="284" width="130" height="126" rx="10" {...stitch} />
          {showMotif && <Motif id={motif} x={345} y={318} s={1.05} color={f.thread} />}
          <Stitched name={name} x={345} y={showMotif ? 362 : 352} width={118} max={26} font={font} color={f.thread} />
        </g>
      </>}

      {kind === "pochon" && <g>
        <rect x="120" y="90" width="240" height="290" rx="22" fill={f.fabric} stroke={f.shade} strokeWidth="2" />
        <line x1="140" y1="126" x2="340" y2="126" stroke={f.thread} strokeOpacity="0.45" strokeWidth="4" strokeDasharray="3 4" />
        <rect x="318" y="116" width="14" height="22" rx="4" fill={f.thread} fillOpacity="0.55" />
        <rect x="136" y="146" width="208" height="218" rx="14" {...stitch} />
        {showMotif && <Motif id={motif} x={240} y={212} s={1.7} color={f.thread} />}
        <Stitched name={name} x={240} y={showMotif ? 290 : 270} width={190} max={40} font={font} color={f.thread} />
      </g>}

      {kind === "carte" && <g transform="rotate(-4 240 240)">
        <rect x="110" y="140" width="260" height="190" rx="6" fill="#fbfaf7" stroke="#d9d6cc" strokeWidth="2" />
        {[0, 1, 2].map((i) => <line key={i} x1="140" y1={200 + i * 34} x2={i === 2 ? 270 : 340} y2={200 + i * 34} stroke="#b9c0c7" strokeWidth="3" strokeLinecap="round" />)}
        <Motif id="etoile" x={330} y={168} s={0.9} color="#9aa5b1" />
      </g>}

      {kind === "lingettes" && <g>
        <rect x="150" y="170" width="190" height="190" rx="14" fill={f.shade} transform="rotate(8 245 265)" />
        <rect x="130" y="140" width="190" height="190" rx="14" fill={f.fabric} />
        <rect x="144" y="154" width="162" height="162" rx="8" {...stitch} />
      </g>}
    </svg>
  )
}

import { fabricOf } from "@/lib/personalization"

// Mise en scène des articles SILAZ tant que les photos de l'atelier n'existent pas, et aperçu de la
// personnalisation : la cape pliée comme dans le coffret, capuche dessus, prénom et motif brodés ; le pochon
// posé devant. Éponge suggérée par une texture de bouclettes, volume par un dégradé doux, broderie par un
// reflet sur le fil. Aperçu indicatif : l'atelier ajuste la mise en page réelle de la broderie.

export type ArtKind = "duo" | "pochon" | "carte" | "lingettes"

export const artKindOf = (handle?: string | null): ArtKind =>
  handle?.includes("pochon") ? "pochon" : handle?.includes("carte") ? "carte" : handle?.includes("lingette") ? "lingettes" : "duo"

const FONT_FAMILY: Record<string, string> = { douce: "Pacifico, cursive", classique: "'Young Serif', Georgia, serif" }

/** Mélange de deux couleurs hexadécimales (t = part de `to`). */
function mix(from: string, to: string, t: number) {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const a = p(from), b = p(to)
  return `#${a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0")).join("")}`
}

// Identifiants des dégradés et motifs : tirés du contenu du dessin. Deux dessins identiques sur une page
// partagent donc des définitions identiques (aucun conflit), sans recourir à un hook.
function uid(s: string) {
  let h = 5381
  for (const c of s) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0
  return `ca${h.toString(36)}`
}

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

/** Prénom brodé : ombre sous le fil, fil, puis reflet satiné ; réduit pour tenir dans `width`. */
function Stitched({ name, x, y, width, max, font, color }: { name: string; x: number; y: number; width: number; max: number; font?: string; color: string }) {
  if (!name) return null
  const factor = font === "classique" ? 0.62 : 0.66
  const size = Math.max(12, Math.min(max, width / Math.max(1, [...name].length * factor)))
  const family = FONT_FAMILY[font ?? "douce"] ?? FONT_FAMILY.douce
  return (
    <g fontFamily={family} fontSize={size} textAnchor="middle">
      <text x={x} y={y + 1.6} fill="#000" fillOpacity={0.2}>{name}</text>
      <text x={x} y={y} fill={color} stroke={color} strokeWidth={0.6}>{name}</text>
      <text x={x} y={y - 0.6} fill="none" stroke={mix(color, "#ffffff", 0.55)} strokeOpacity={0.45} strokeWidth={0.5}>{name}</text>
    </g>
  )
}

export function CraftArt({ kind = "duo", color, name = "", motif, font, className, label }: {
  kind?: ArtKind; color?: string | null; name?: string; motif?: string; font?: string; className?: string; label?: string
}) {
  const f = fabricOf(color)
  const id = uid([kind, color, name, motif, font].join("|"))
  const light = mix(f.fabric, "#ffffff", 0.35)
  const deep = mix(f.shade, "#000000", 0.08)
  const fill = `url(#${id}-fab)`
  const terry = `url(#${id}-terry)`
  const piping = { fill: "none", stroke: f.thread, strokeOpacity: 0.28, strokeWidth: 1.4, strokeDasharray: "4 5", strokeLinecap: "round" as const }
  const showMotif = motif && motif !== "prenom-seul"
  return (
    <svg viewBox="0 0 480 480" className={className} role="img" aria-label={label ?? "Illustration de l'article"}>
      <defs>
        <linearGradient id={`${id}-fab`} x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor={light} /><stop offset="0.55" stopColor={f.fabric} /><stop offset="1" stopColor={f.shade} />
        </linearGradient>
        <linearGradient id={`${id}-hood`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mix(f.shade, "#ffffff", 0.12)} /><stop offset="1" stopColor={deep} />
        </linearGradient>
        {/* Bouclettes de l'éponge */}
        <pattern id={`${id}-terry`} width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="1.8" cy="1.8" r="0.95" fill={deep} fillOpacity="0.32" />
          <circle cx="5.3" cy="5.3" r="0.95" fill="#ffffff" fillOpacity="0.28" />
        </pattern>
        <radialGradient id={`${id}-shadow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#3b2a22" stopOpacity="0.22" /><stop offset="1" stopColor="#3b2a22" stopOpacity="0" />
        </radialGradient>
      </defs>

      {kind === "duo" && <>
        <ellipse cx="240" cy="408" rx="200" ry="24" fill={`url(#${id}-shadow)`} />
        {/* Cape pliée : pile de plis, puis la capuche posée dessus */}
        <rect x="64" y="196" width="270" height="196" rx="30" fill={deep} />
        <rect x="64" y="186" width="270" height="196" rx="30" fill={fill} />
        <rect x="64" y="186" width="270" height="196" rx="30" fill={terry} />
        <path d="M78 300 Q199 318 320 300" fill="none" stroke={deep} strokeOpacity="0.35" strokeWidth="5" strokeLinecap="round" />
        <rect x="78" y="200" width="242" height="168" rx="22" {...piping} />
        {/* Capuche rabattue sur le dessus : large et basse, comme sur une cape pliée */}
        <path d="M199 96 C236 96 300 150 330 206 Q199 226 68 206 C98 150 162 96 199 96 Z" fill={`url(#${id}-hood)`} />
        <path d="M199 96 C236 96 300 150 330 206 Q199 226 68 206 C98 150 162 96 199 96 Z" fill={terry} />
        <path d="M82 204 Q199 222 316 204" {...piping} strokeOpacity={0.45} />
        {showMotif && <Motif id={motif} x={199} y={140} s={1.15} color={f.thread} />}
        <Stitched name={name} x={199} y={showMotif ? 190 : 178} width={196} max={32} font={font} color={f.thread} />

        {/* Pochon assorti, fermé par une glissière (pas de cordon) */}
        <g transform="rotate(6 362 330)">
          <rect x="290" y="244" width="146" height="176" rx="18" fill={deep} transform="translate(0 6)" />
          <rect x="290" y="244" width="146" height="176" rx="18" fill={fill} />
          <rect x="290" y="244" width="146" height="176" rx="18" fill={terry} />
          <path d="M304 266 H422" stroke={f.thread} strokeOpacity="0.5" strokeWidth="3.4" strokeDasharray="1.6 2.6" strokeLinecap="round" />
          <rect x="405" y="259" width="10" height="17" rx="3.5" fill={mix(f.thread, f.fabric, 0.35)} />
          <rect x="300" y="280" width="126" height="130" rx="12" {...piping} />
          {showMotif && <Motif id={motif} x={363} y={318} s={1} color={f.thread} />}
          <Stitched name={name} x={363} y={showMotif ? 362 : 352} width={112} max={25} font={font} color={f.thread} />
        </g>
      </>}

      {kind === "pochon" && <g>
        <ellipse cx="240" cy="404" rx="150" ry="20" fill={`url(#${id}-shadow)`} />
        <rect x="116" y="96" width="248" height="296" rx="26" fill={deep} transform="translate(0 8)" />
        <rect x="116" y="96" width="248" height="296" rx="26" fill={fill} />
        <rect x="116" y="96" width="248" height="296" rx="26" fill={terry} />
        <path d="M138 132 H342" stroke={f.thread} strokeOpacity="0.5" strokeWidth="4.5" strokeDasharray="2 3.4" strokeLinecap="round" />
        <rect x="318" y="121" width="15" height="24" rx="5" fill={mix(f.thread, f.fabric, 0.35)} />
        <rect x="134" y="152" width="212" height="222" rx="16" {...piping} />
        {showMotif && <Motif id={motif} x={240} y={220} s={1.7} color={f.thread} />}
        <Stitched name={name} x={240} y={showMotif ? 296 : 276} width={188} max={40} font={font} color={f.thread} />
      </g>}

      {kind === "carte" && <g>
        <ellipse cx="240" cy="372" rx="170" ry="18" fill={`url(#${id}-shadow)`} />
        <g transform="rotate(5 250 260)">
          <rect x="112" y="176" width="268" height="178" rx="6" fill="#dcc6a6" />
          <path d="M112 182 L246 270 L380 182" fill="none" stroke="#c7ad89" strokeWidth="2" />
        </g>
        <g transform="rotate(-6 240 230)">
          <rect x="128" y="120" width="236" height="168" rx="5" fill="#fffdf8" stroke="#e6dccb" strokeWidth="1.5" />
          <text x="246" y="186" textAnchor="middle" fontFamily="Pacifico, cursive" fontSize="26" fill="#9a4a2c">Bienvenue</text>
          {[0, 1].map((i) => <line key={i} x1="166" y1={220 + i * 24} x2={i ? 286 : 326} y2={220 + i * 24} stroke="#cdbfae" strokeWidth="2.5" strokeLinecap="round" />)}
          <Motif id="etoile" x={334} y={146} s={0.7} color="#b5603d" />
        </g>
      </g>}

      {kind === "lingettes" && <g>
        <ellipse cx="240" cy="380" rx="150" ry="18" fill={`url(#${id}-shadow)`} />
        <rect x="150" y="186" width="188" height="176" rx="16" fill={deep} transform="rotate(7 244 274)" />
        <rect x="132" y="150" width="190" height="190" rx="16" fill={fill} />
        <rect x="132" y="150" width="190" height="190" rx="16" fill={terry} />
        <rect x="146" y="164" width="162" height="162" rx="10" {...piping} />
        <rect x="132" y="232" width="190" height="22" fill="#d6a39a" fillOpacity="0.85" />
      </g>}
    </svg>
  )
}

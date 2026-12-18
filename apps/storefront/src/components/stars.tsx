export const ratingLabel = (n: number) => n.toLocaleString("fr-FR", { maximumFractionDigits: 1 })

// Étoiles de notation. Remplissage partiel pour une moyenne (4,3 → 4 étoiles et un tiers) ; le libellé
// accessible donne la note en clair.
export function Stars({ value, className = "text-base" }: { value: number; className?: string }) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100))
  return (
    <span role="img" aria-label={`Note : ${ratingLabel(value)} sur 5`} className={`relative inline-block whitespace-nowrap leading-none tracking-[0.12em] ${className}`}>
      <span aria-hidden="true" className="text-line">★★★★★</span>
      <span aria-hidden="true" className="absolute inset-0 overflow-hidden text-[var(--color-terre)]" style={{ width: `${pct}%` }}>★★★★★</span>
    </span>
  )
}

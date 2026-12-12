// Logo NELOMA : monogramme (un N tracé d'un seul fil, dans un cercle piqué comme une broderie) et mot-symbole en
// Young Serif. Dessiné en SVG, sans fichier image : net à toutes les tailles, couleurs de la palette.
export function Monogram({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <circle cx="20" cy="20" r="18.4" fill="none" stroke="var(--color-terre, #b5603d)" strokeWidth="1.5" strokeDasharray="2.2 2.6" strokeLinecap="round" />
      <path d="M13.5 27.5V12.5L26.5 27.5V12.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function Logo({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Monogram className="h-9 w-9 text-accent" />
      <span className="font-display text-[1.5rem] leading-none tracking-[0.2em]">{name}</span>
    </span>
  )
}

// Logo SILAZ : monogramme (un S tracé d'un seul fil, dans un cercle piqué comme une broderie) et mot-symbole en
// Young Serif. Dessiné en SVG, sans fichier image : net à toutes les tailles, couleurs de la palette.
export function Monogram({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <circle cx="20" cy="20" r="18.4" fill="none" stroke="var(--color-terre, #b5603d)" strokeWidth="1.5" strokeDasharray="2.2 2.6" strokeLinecap="round" />
      <path d="M25.6 14.4C24.4 12.8 22.4 11.9 20 11.9C16.9 11.9 14.6 13.6 14.6 16C14.6 18.6 17.1 19.5 20.1 20.2C23.3 20.9 25.8 21.9 25.8 24.6C25.8 27.1 23.3 28.9 20.1 28.9C17.5 28.9 15.3 27.9 14 26.1" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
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

// Règles de la relance de panier (SLZ-7), sans dépendance : testées seules.
export const REMINDER_DELAY_H = 3, REMINDER_WINDOW_H = 48, RECOVERY_DAYS = 7, UNSUBSCRIBE_DAYS = 365

export type ReminderCart = {
  id: string; email?: string | null; created_at: Date | string; updated_at: Date | string; completed_at?: Date | string | null
  metadata?: Record<string, unknown> | null; items?: { title: string; variant_title?: string | null; quantity: number; metadata?: Record<string, unknown> | null }[] | null
}
export type Blocker = "sans-email" | "vide" | "commandé" | "déjà-relancé" | "trop-récent" | "trop-ancien" | "désinscrit" | "commande-passée-ailleurs"

/** Pourquoi ce panier ne doit PAS être relancé (null = à relancer). */
export function reminderBlocker(c: ReminderCart, ctx: { now: Date; optedOut: boolean; orderedSince: boolean; ignoreAge?: boolean }): Blocker | null {
  if (!c.email) return "sans-email"
  if (!c.items?.length) return "vide"
  if (c.completed_at) return "commandé"
  if (c.metadata?.reminder_sent_at) return "déjà-relancé"
  const idle = ctx.now.getTime() - new Date(c.updated_at).getTime()
  if (!ctx.ignoreAge && idle < REMINDER_DELAY_H * 3_600_000) return "trop-récent"
  if (!ctx.ignoreAge && idle > REMINDER_WINDOW_H * 3_600_000) return "trop-ancien"
  if (ctx.optedOut) return "désinscrit"
  if (ctx.orderedSince) return "commande-passée-ailleurs"
  return null
}


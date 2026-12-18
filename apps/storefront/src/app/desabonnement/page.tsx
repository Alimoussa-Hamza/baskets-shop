import type { Metadata } from "next"
import { UnsubscribeButton } from "@/components/unsubscribe-button"

export const metadata: Metadata = { title: "Rappels de panier", robots: { index: false, follow: false } }

export default async function DesabonnementPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams
  return (
    <section className="mx-auto max-w-xl">
      <h1 className="text-[2.2rem] leading-tight">Rappels de panier</h1>
      <p className="mt-3 text-muted">Quand une commande est commencée mais pas terminée, nous envoyons un seul rappel par e-mail. Vous pouvez refuser ces rappels pour cette adresse.</p>
      <div className="mt-8"><UnsubscribeButton token={typeof t === "string" ? t : ""} /></div>
    </section>
  )
}

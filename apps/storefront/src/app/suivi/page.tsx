import type { Metadata } from "next"
import { OrderTracking } from "@/components/order-tracking"

export const metadata: Metadata = {
  title: "Suivre ma commande",
  description: "Où en est votre coffret ? Suivez la broderie et l'expédition avec votre numéro de commande.",
  robots: { index: false },
}

export default async function SuiviPage({ searchParams }: { searchParams: Promise<{ commande?: string }> }) {
  const { commande } = await searchParams
  const initial = /^\d{1,9}$/.test(commande ?? "") ? commande! : ""
  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="text-[2.2rem] leading-tight md:text-[2.8rem]">Suivre ma commande</h1>
      <p className="mt-3 max-w-prose text-muted">Saisissez votre numéro de commande et votre e-mail : vous verrez où en est la broderie, puis le colis. Aucun compte n'est nécessaire.</p>
      <div className="mt-8"><OrderTracking initialOrder={initial} /></div>
    </section>
  )
}

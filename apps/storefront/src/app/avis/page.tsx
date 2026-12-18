import type { Metadata } from "next"
import { ReviewForm } from "@/components/review-form"

export const metadata: Metadata = { title: "Donner mon avis", robots: { index: false, follow: false } }

export default async function AvisPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams
  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="text-[2.2rem] leading-tight md:text-[2.8rem]">Votre avis compte</h1>
      <p className="mt-3 max-w-prose text-muted">Dites-nous ce que vous avez pensé de votre commande : la broderie, la qualité, l'effet du cadeau. Les avis aident d'autres parents et proches à choisir.</p>
      <div className="mt-8"><ReviewForm token={typeof t === "string" ? t : ""} /></div>
    </section>
  )
}

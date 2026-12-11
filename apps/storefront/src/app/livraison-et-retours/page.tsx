import type { Metadata } from "next"
import { LegalDraft } from "@/components/legal-draft"
import { PersonalizedClause } from "@/components/legal-blocks"

export const metadata: Metadata = { title: "Livraison et retours", robots: { index: false } }

export default function Page() {
  return <LegalDraft title="Livraison et retours"><PersonalizedClause /></LegalDraft>
}

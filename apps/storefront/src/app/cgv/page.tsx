import type { Metadata } from "next"
import { LegalDraft } from "@/components/legal-draft"
import { PersonalizedClause } from "@/components/legal-blocks"

export const metadata: Metadata = { title: "Conditions générales de vente", robots: { index: false } }

export default function Page() {
  return <LegalDraft title="Conditions générales de vente"><PersonalizedClause /></LegalDraft>
}

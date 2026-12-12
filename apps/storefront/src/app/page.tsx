import { SITE_NAME, TAGLINE } from "@/lib/site"
import { BRAND } from "@/lib/brand"
import { JsonLd } from "@/components/json-ld"
import { SilazHome } from "@/components/silaz-home"
import { organizationJsonLd, pageMeta } from "@/lib/seo"

export const revalidate = 300

export const metadata = pageMeta({
  title: `${SITE_NAME} – ${TAGLINE}`, absoluteTitle: true, path: "/",
  description: BRAND.description,
})

export default function Home() {
  return <><JsonLd data={organizationJsonLd()} /><SilazHome /></>
}

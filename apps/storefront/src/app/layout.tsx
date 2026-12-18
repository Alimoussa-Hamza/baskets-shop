import type { Metadata } from "next"
import "./globals.css"
import { SITE_NAME, SITE_URL, TAGLINE } from "@/lib/site"
import { BRAND } from "@/lib/brand"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { CookieBanner } from "@/components/cookie-banner"
import { Analytics } from "@/components/analytics"

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} – ${TAGLINE}`, template: `%s | ${SITE_NAME}` },
  description: BRAND.description,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        {/* En premier : ses effets s'exécutent avant ceux des pages (événements de la page d'arrivée mesurés) */}
        <Analytics />
        <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[60] focus:rounded focus:bg-white focus:p-3">Aller au contenu</a>
        <Header />
        <main id="contenu" className="mx-auto min-h-[60vh] max-w-[1200px] px-4 py-8">{children}</main>
        <Footer />
        <CookieBanner />
      </body>
    </html>
  )
}

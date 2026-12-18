"use client"

import { usePathname } from "next/navigation"
import { useEffect, useRef } from "react"
import { readConsent } from "./cookie-banner"
import { MATOMO_SITE_ID, MATOMO_URL, analyticsConfigured } from "@/lib/analytics"

// Charge Matomo seulement avec l'accord « Mesure d'audience », et le retire si l'accord est retiré
// (cookies Matomo supprimés, page rechargée sans le script). Pages vues : chemin seul, sans paramètres.
const pageUrl = () => location.origin + location.pathname

function load() {
  if (window.__silazMatomo) return
  const q = (window._paq = window._paq ?? [])
  window.__silazMatomo = true
  if (location.protocol === "https:") q.push(["setSecureCookie", true])
  q.push(["setCustomUrl", pageUrl()])
  q.push(["setReferrerUrl", document.referrer ? new URL(document.referrer).origin + new URL(document.referrer).pathname : ""])
  q.push(["trackPageView"])
  q.push(["enableLinkTracking"])
  q.push(["setTrackerUrl", `${MATOMO_URL}/matomo.php`])
  q.push(["setSiteId", MATOMO_SITE_ID])
  const s = document.createElement("script")
  s.async = true; s.src = `${MATOMO_URL}/matomo.js`; s.id = "matomo-js"
  document.head.appendChild(s)
}

function unload() {
  for (const c of document.cookie.split("; ")) {
    const name = c.split("=")[0]
    if (/^_pk_|^mtm_/.test(name)) document.cookie = `${name}=; Max-Age=0; Path=/`
  }
  location.reload()
}

export function Analytics() {
  const pathname = usePathname()
  const last = useRef<string | null>(null)

  useEffect(() => {
    if (!analyticsConfigured) return
    if (readConsent()?.analytics) load()
    const onChange = (e: Event) => {
      const c = (e as CustomEvent<{ analytics: boolean }>).detail
      if (c?.analytics) load()
      else if (window.__silazMatomo) unload()
    }
    window.addEventListener("consent-changed", onChange)
    return () => window.removeEventListener("consent-changed", onChange)
  }, [])

  // Navigation interne (sans rechargement) : une page vue par changement de chemin, titre à jour
  useEffect(() => {
    const prev = last.current
    last.current = pathname
    if (prev === null || prev === pathname || !window.__silazMatomo) return
    const t = setTimeout(() => {
      window._paq?.push(["setReferrerUrl", location.origin + prev], ["setCustomUrl", pageUrl()], ["setDocumentTitle", document.title], ["trackPageView"])
    }, 50)
    return () => clearTimeout(t)
  }, [pathname])

  return null
}

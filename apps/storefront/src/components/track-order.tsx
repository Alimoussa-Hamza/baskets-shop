"use client"

import { useEffect } from "react"
import { trackOrder, type TrackedOrder } from "@/lib/analytics"

// Page de confirmation : commande transmise à Matomo (montants et articles, aucune donnée personnelle).
// Attend que Matomo soit prêt si l'accord vient d'être donné sur cette page.
export function TrackOrder({ order }: { order: TrackedOrder }) {
  useEffect(() => {
    let tries = 0
    const t = setInterval(() => {
      if (!window.__silazMatomo && ++tries <= 20) return
      clearInterval(t)
      // Une seule fois par commande et par onglet (rechargement de la page de confirmation)
      const key = `matomo-order-${order.id}`
      try { if (sessionStorage.getItem(key)) return; if (window.__silazMatomo) sessionStorage.setItem(key, "1") } catch {}
      trackOrder(order)
    }, 100)
    return () => clearInterval(t)
  }, [order])
  return null
}

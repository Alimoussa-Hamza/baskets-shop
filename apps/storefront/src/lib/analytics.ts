// Mesure d'audience Matomo (SLZ-4). Rien n'est envoyé tant que le visiteur n'a pas accepté « Mesure d'audience »
// dans le bandeau cookies : sans accord, window._paq n'existe pas et ces fonctions ne font rien.
// Données envoyées : pages vues (chemin seul, sans paramètres : ni prénom, ni n° de commande), 4 étapes de
// conversion et le montant des commandes. Jamais de nom, d'e-mail, d'adresse ni de prénom brodé.

type Cmd = [string, ...unknown[]]
declare global { interface Window { _paq?: Cmd[]; __silazMatomo?: boolean } }

export const MATOMO_URL = (process.env.NEXT_PUBLIC_MATOMO_URL ?? "").trim().replace(/\/+$/, "")
export const MATOMO_SITE_ID = (process.env.NEXT_PUBLIC_MATOMO_SITE_ID ?? "").trim()
export const analyticsConfigured = /^https?:\/\/[^\s"<>]+$/.test(MATOMO_URL) && /^\d+$/.test(MATOMO_SITE_ID)

// Envoi décalé de 100 ms : après une navigation, la page vue (envoyée 50 ms après, titre à jour) part d'abord,
// et l'événement est rangé sous la bonne page dans Matomo.
export function track(...cmd: Cmd) {
  if (typeof window === "undefined") return
  setTimeout(() => { if (window.__silazMatomo && window._paq) window._paq.push(cmd) }, 100)
}

// Catégories et actions : un vocabulaire fixe, pour des rapports lisibles dans Matomo
export const trackAddToCart = (product: string, price: number) => track("trackEvent", "Panier", "Ajout", product, price)
export const trackCheckoutStart = () => track("trackEvent", "Commande", "Début")
export const trackPaymentStep = () => track("trackEvent", "Commande", "Paiement")

export type TrackedOrder = {
  id: string; total: number; subtotal: number; tax: number; shipping: number; discount: number
  items: { sku: string; name: string; category: string; price: number; quantity: number }[]
}
export function trackOrder(o: TrackedOrder) {
  for (const i of o.items) track("addEcommerceItem", i.sku, i.name, i.category, i.price, i.quantity)
  // Matomo ignore un 2e envoi du même n° de commande (rechargement de la page de confirmation)
  track("trackEcommerceOrder", o.id, o.total, o.subtotal, o.tax, o.shipping, o.discount || false)
  track("trackEvent", "Commande", "Confirmée", undefined, o.total)
}

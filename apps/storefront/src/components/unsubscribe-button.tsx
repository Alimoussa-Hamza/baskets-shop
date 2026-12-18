"use client"

import { useState } from "react"
import { BACKEND_URL, PUBLISHABLE_KEY } from "@/lib/site"

// Confirmation explicite : un logiciel de messagerie qui « visite » les liens ne doit désinscrire personne.
export function UnsubscribeButton({ token }: { token: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">(token ? "idle" : "error")
  async function go() {
    setState("busy")
    try {
      const r = await fetch(`${BACKEND_URL}/store/reminders/unsubscribe`, { method: "POST", headers: { "content-type": "application/json", "x-publishable-api-key": PUBLISHABLE_KEY }, body: JSON.stringify({ token }) })
      setState(r.ok ? "done" : "error")
    } catch { setState("error") }
  }
  if (state === "done") return <p role="status" className="card p-6">C'est fait : vous ne recevrez plus de rappel de panier. Les e-mails liés à vos commandes (confirmation, expédition) continuent d'arriver normalement.</p>
  if (state === "error") return <p role="alert" className="card p-6">Ce lien n'est plus valable. Pour ne plus recevoir de rappel, écrivez-nous depuis la page Contact.</p>
  return <button type="button" className="btn-primary" onClick={go} disabled={state === "busy"}>{state === "busy" ? "Enregistrement…" : "Ne plus recevoir de rappel"}</button>
}

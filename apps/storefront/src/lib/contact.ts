// Sujets du formulaire de contact : mêmes clés que le backend (ContactSchema). Fichier partagé serveur/client :
// une page serveur ne peut pas lire les valeurs exportées d'un module "use client".
export const SUBJECTS = {
  avant_achat: "Une question avant d'acheter",
  commande: "Ma commande",
  souci: "Un souci avec un article",
  autre: "Autre chose",
} as const
export type Subject = keyof typeof SUBJECTS
export const isSubject = (v: unknown): v is Subject => typeof v === "string" && Object.hasOwn(SUBJECTS, v)

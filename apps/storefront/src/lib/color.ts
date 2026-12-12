/** Teinte douce : `amount` de la couleur `hex` mélangée à un fond clair (`base`). */
export function tint(hex: string, amount: number, base = "#f6f1e7"): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const [a, b] = [p(hex), p(base)]
  return `rgb(${a.map((v, i) => Math.round(v * amount + b[i] * (1 - amount))).join(",")})`
}

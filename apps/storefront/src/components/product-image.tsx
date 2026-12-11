import Image from "next/image"
import { mainHex } from "@/lib/catalog"
import { SneakerArt, tint } from "./sneaker-art"
import { CraftArt, artKindOf } from "./craft-art"
import { BRAND } from "@/lib/brand"
import { fabricOf } from "@/lib/personalization"

/** Photo produit, ou illustration teintée à la couleur du produit tant que vos photos d'échantillons n'existent pas (jamais d'images de marques). */
export function ProductImage({ src, alt, color, handle, priority = false, sizes = "(min-width:1024px) 25vw, 50vw" }: { src: string | null; alt: string; color?: string | null; handle?: string | null; priority?: boolean; sizes?: string }) {
  if (src) return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
  if (BRAND.id === "douceur") return (
    <div className="flex h-full w-full items-center justify-center" style={{ background: tint(fabricOf(color).fabric, 0.22, "#f4f6f3") }}>
      <CraftArt kind={artKindOf(handle)} color={color} className="w-[86%] max-w-[440px]" label={`${alt} (photo à venir)`} />
    </div>)
  const hex = mainHex(color) || "#111111"
  return (
    <div role="img" aria-label={`${alt} (photo à venir)`} className="flex h-full w-full items-center justify-center transition-colors duration-500" style={{ background: tint(hex, 0.06, "#eeede8") }}>
      <SneakerArt color={hex} className="w-[88%] max-w-[440px] -rotate-3 transition-transform duration-500 group-hover:rotate-0 group-hover:scale-105" />
    </div>
  )
}

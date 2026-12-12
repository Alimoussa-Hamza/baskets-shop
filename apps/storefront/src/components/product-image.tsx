import Image from "next/image"
import { tint } from "@/lib/color"
import { CraftArt, artKindOf } from "./craft-art"
import { fabricOf } from "@/lib/personalization"

/** Photo produit ; tant que les photos de l'atelier n'existent pas, l'article dessiné dans un cadre en arche,
 * teinté de son coloris. */
export function ProductImage({ src, alt, color, handle, priority = false, sizes = "(min-width:1024px) 25vw, 50vw" }: { src: string | null; alt: string; color?: string | null; handle?: string | null; priority?: boolean; sizes?: string }) {
  if (src) return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
  return (
    <div className="flex h-full w-full items-end justify-center bg-paper px-[9%] pt-[7%]">
      <div className="arch flex h-full w-full items-end justify-center transition-colors duration-500" style={{ background: tint(fabricOf(color).fabric, 0.3) }}>
        <CraftArt kind={artKindOf(handle)} color={color} className="w-[94%] max-w-[440px] transition-transform duration-500 group-hover:-translate-y-1" label={`${alt} (photo à venir)`} />
      </div>
    </div>
  )
}

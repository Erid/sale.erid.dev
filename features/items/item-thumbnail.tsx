import Image from "next/image"
import { getImagePublicUrl } from "@/lib/catalog/image"
import { cn } from "@/lib/utils"
import type { ItemOption } from "./queries"

interface ItemThumbnailProps {
  item: Pick<ItemOption, "name" | "images">
  /** Width and height in pixels. */
  size: number
  className?: string
}

/** An item's main photo in a small square, or a dash when it has none. */
export function ItemThumbnail({ item, size, className }: ItemThumbnailProps) {
  const photo = item.images.find((image) => image.is_primary) ?? item.images[0]

  return (
    <div
      style={{ width: size, height: size }}
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted ring-1 ring-border/40",
        className,
      )}
    >
      {photo ? (
        <Image
          src={getImagePublicUrl(photo.storage_path)}
          alt={photo.alt_text ?? item.name}
          width={size}
          height={size}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="text-muted-foreground text-xs">—</span>
      )}
    </div>
  )
}

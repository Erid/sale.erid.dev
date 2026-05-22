"use client"

import { MasonryPhotoAlbum } from "react-photo-album"
import "react-photo-album/masonry.css"
import type {
  Photo,
  RenderPhotoProps,
  RenderPhotoContext,
} from "react-photo-album"
import { ItemCard } from "./item-card"
import { EmptyState } from "./empty-state"
import { useTranslations } from "next-intl"
import { getImagePublicUrl } from "@/lib/catalog/image"
import type { ItemWithDetails, ItemImage } from "@/lib/catalog/types"

interface ItemMasonryProps {
  items: ItemWithDetails[]
  onClearFilters?: () => void
}

interface PhotoWithItem extends Photo {
  item: ItemWithDetails
}

function primaryImage(item: ItemWithDetails): ItemImage | undefined {
  return item.images.find((img) => img.is_primary) ?? item.images[0]
}

export function ItemMasonry({ items, onClearFilters }: ItemMasonryProps) {
  const t = useTranslations("catalog")

  if (items.length === 0) {
    return (
      <EmptyState
        title={t("noResults")}
        description={t("noResultsHint")}
        action={
          onClearFilters
            ? { label: t("clearFilters"), onClick: onClearFilters }
            : undefined
        }
      />
    )
  }

  const photos = items.flatMap((item) => {
    const img = primaryImage(item)
    if (!img) return []
    const photo: PhotoWithItem = {
      src: getImagePublicUrl(img.storage_path),
      width: img.width,
      height: img.height,
      key: item.id,
      item,
    }
    return [photo]
  })

  // Items without images rendered below the masonry grid
  const itemsWithoutImages = items.filter((item) => item.images.length === 0)

  return (
    <div className="space-y-4">
      {photos.length > 0 && (
        <MasonryPhotoAlbum<PhotoWithItem>
          photos={photos}
          columns={(containerWidth) => {
            if (containerWidth < 480) return 2
            if (containerWidth < 768) return 2
            if (containerWidth < 1024) return 3
            if (containerWidth < 1440) return 4
            return 5
          }}
          spacing={(containerWidth) => {
            if (containerWidth < 640) return 10
            return 14
          }}
          render={{
            photo: (
              _props: RenderPhotoProps,
              context: RenderPhotoContext<PhotoWithItem>
            ) => (
              <ItemCard
                key={context.photo.item.id}
                item={context.photo.item}
                style={{
                  width: context.width,
                  height: context.height,
                  display: "block",
                }}
              />
            ),
          }}
        />
      )}
      {itemsWithoutImages.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {itemsWithoutImages.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  )
}

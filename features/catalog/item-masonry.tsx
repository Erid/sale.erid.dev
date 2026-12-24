"use client"

import { useTranslations } from "next-intl"
import { MasonryPhotoAlbum, type Photo } from "react-photo-album"
import "react-photo-album/masonry.css"
import { EmptyState } from "@/components/empty-state"
import { mainPhoto } from "@/lib/photos"
import { ItemCard } from "./item-card"
import type { CatalogItem } from "./queries"

interface ItemMasonryProps {
  items: CatalogItem[]
  onClearFilters: () => void
}

/** Columns of cards. Each card goes to the shortest column, so the order still reads downwards. */
export function ItemMasonry({ items, onClearFilters }: ItemMasonryProps) {
  const t = useTranslations("catalog")

  if (items.length === 0) {
    return (
      <EmptyState
        title={t("noResults")}
        description={t("noResultsHint")}
        action={{ label: t("clearFilters"), onClick: onClearFilters }}
      />
    )
  }

  return (
    <MasonryPhotoAlbum
      photos={items.map(toPhoto)}
      columns={(width) => (width < 768 ? 2 : width < 1024 ? 3 : width < 1440 ? 4 : 5)}
      spacing={(width) => (width < 640 ? 10 : 14)}
      render={{
        // The album only picks the column. A card is taller than its photo and sets its own height.
        photo: (_, { photo }) => <ItemCard key={photo.item.id} item={photo.item} />,
      }}
    />
  )
}

/** An item without a photo takes the space of its placeholder, which is 4:3. */
function toPhoto(item: CatalogItem): Photo & { item: CatalogItem } {
  const { width, height } = mainPhoto(item.images) ?? { width: 4, height: 3 }
  return { src: "", width, height, key: item.id, item }
}

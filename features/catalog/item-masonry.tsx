"use client"

import { useSyncExternalStore } from "react"
import { Search } from "lucide-react"
import { useTranslations } from "next-intl"
import { MasonryPhotoAlbum, type Photo } from "react-photo-album"
import "react-photo-album/masonry.css"
import { EmptyState } from "@/components/empty-state"
import { mainPhoto } from "@/lib/photos"
import { cn } from "@/lib/utils"
import { ItemCard } from "./item-card"
import { rememberOpenedItem } from "./last-collection"
import type { CatalogItem } from "./queries"

interface ItemMasonryProps {
  items: CatalogItem[]
  onClearFilters: () => void
}

/** Columns of cards. Each card goes to the shortest column, so the order still reads downwards. */
export function ItemMasonry({ items, onClearFilters }: ItemMasonryProps) {
  const t = useTranslations("catalog")
  const isMeasured = useIsMeasured()

  if (items.length === 0) {
    return (
      <EmptyState
        title={t("noResults")}
        description={t("noResultsHint")}
        icon={<Search className="size-5 text-muted-foreground" />}
        action={{ label: t("clearFilters"), onClick: onClearFilters }}
      />
    )
  }

  return (
    // The server draws two columns, as a phone shows them. A wider screen would see them jump.
    <div className={cn(!isMeasured && "md:invisible")}>
      <MasonryPhotoAlbum
        photos={items.map(toPhoto)}
        defaultContainerWidth={PHONE_WIDTH}
        columns={(width) => (width < 744 ? 2 : width < 936 ? 3 : 4)}
        spacing={(width) => (width < 744 ? 10 : width < 936 ? 14 : 18)}
        render={{
          // The album only picks the column. A card is taller than its photo and sets its own height.
          photo: (_, { photo, index }) => (
            <ItemCard
              key={photo.item.id}
              item={photo.item}
              loadsNow={index < 4}
              onOpen={() => rememberOpenedItem(photo.item.slug)}
            />
          ),
        }}
      />
    </div>
  )
}

/** The width of the columns on a common phone. Others differ too little to move a card. */
const PHONE_WIDTH = 366

/** False on the server and until the page has started, when the album knows the screen's width. */
function useIsMeasured() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )
}

/** An item without a photo takes about the space of its text. */
function toPhoto(item: CatalogItem): Photo & { item: CatalogItem } {
  const { width, height } = mainPhoto(item.images) ?? { width: 5, height: 3 }
  return { src: "", width, height, key: item.id, item }
}

"use client"

import { useEffect } from "react"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Link, useRouter } from "@/i18n/navigation"
import { cn } from "@/lib/utils"
import { forgetOpenedItem, useLastCollection } from "./last-collection"

interface CollectionReturnProps {
  itemSlug: string
  /** The public collections the item is in. */
  lists: { slug: string; name: string }[]
}

/** The way back to the collection a buyer came from or, after a shared link, to the item's own. */
export function CollectionReturn({ itemSlug, lists }: CollectionReturnProps) {
  const t = useTranslations("item")
  const locale = useLocale()
  const router = useRouter()
  const last = useLastCollection()
  const cameFrom = lists.find(({ slug }) => slug === last?.slug)
  // The page before this one is the collection, in this language.
  const isPrevious = last?.openedItem === itemSlug && last.locale === locale

  useEffect(() => {
    // After a related item, going back would no longer reach the collection.
    if (last?.openedItem && last.openedItem !== itemSlug) forgetOpenedItem()
  }, [last, itemSlug])

  if (last && cameFrom) {
    return (
      <Link
        href={`/l/${last.slug}${last.search}`}
        onClick={(event) => {
          if (!isPrevious || event.metaKey || event.ctrlKey || event.shiftKey) return
          // Unlike a new visit, going back also returns to the same place on the page.
          event.preventDefault()
          router.back()
        }}
        className={cn(buttonVariants({ variant: "outline" }), "h-8.5 max-w-full px-3 text-xs")}
      >
        <ArrowLeft className="size-3.5" />
        <span className="truncate">{t("backToCollection", { name: cameFrom.name })}</span>
        {last.filterCount > 0 && (
          <Badge variant="primary" className="font-mono text-[10.5px]">
            {t("filtersKept", { count: last.filterCount })}
          </Badge>
        )}
      </Link>
    )
  }

  if (lists.length === 0) return null

  return (
    <nav
      aria-label={t("listedIn")}
      className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-card px-2.5 py-2 text-xs"
    >
      <span className="font-semibold text-muted-foreground" aria-hidden>
        {t("listedIn")}
      </span>
      {lists.map(({ slug, name }) => (
        <Link
          key={slug}
          href={`/l/${slug}`}
          className="inline-flex min-h-6.5 items-center gap-1 rounded-full bg-primary-tint px-2.5 text-[11.5px] font-bold text-primary-tint-fg"
        >
          {name}
          <ArrowRight className="size-3 shrink-0" />
        </Link>
      ))}
    </nav>
  )
}

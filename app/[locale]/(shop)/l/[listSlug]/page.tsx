import type { Locale } from "next-intl"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { CollectionPage } from "@/features/catalog/collection-page"
import { parseFilters, type RawSearchParams } from "@/features/catalog/filters"
import {
  getCollectionCategories,
  getPublicCollection,
  searchItems,
} from "@/features/catalog/queries"
import { getTags } from "@/features/taxonomy/queries"
import { crcPerUsd } from "@/lib/exchange-rate"
import { SHARE_IMAGE } from "@/lib/share-image"

type Props = {
  params: Promise<{ locale: Locale; listSlug: string }>
  searchParams: Promise<RawSearchParams>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { listSlug, locale } = await params
  const collection = await getPublicCollection(listSlug)
  if (!collection) return {}

  const t = await getTranslations({ locale, namespace: "home" })
  const title = collection.name
  const description = collection.description ?? undefined

  return {
    title,
    description: description ?? t("subtitle"),
    openGraph: { title, description, type: "website", images: SHARE_IMAGE },
    twitter: { card: "summary_large_image", title, description, images: SHARE_IMAGE },
  }
}

export default async function ListPage({ params, searchParams }: Props) {
  const { locale, listSlug } = await params
  setRequestLocale(locale)

  const collection = await getPublicCollection(listSlug)
  if (!collection) notFound()

  const filters = parseFilters(await searchParams)
  const [items, categories, tags] = await Promise.all([
    searchItems(collection, filters),
    getCollectionCategories(collection),
    getTags(),
  ])

  return (
    <CollectionPage
      collection={collection}
      items={items}
      filters={filters}
      categories={categories}
      tags={tags}
      crcPerUsd={crcPerUsd()}
    />
  )
}

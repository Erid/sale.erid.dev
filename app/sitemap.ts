import type { MetadataRoute } from "next"
import { getPublicPages } from "@/features/catalog/queries"
import { routing } from "@/i18n/routing"

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://sale.erid.dev"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { collections, items } = await getPublicPages()

  return [
    ...inEveryLocale("", { changeFrequency: "daily", priority: 1 }),
    ...collections.flatMap(({ slug, updated_at }) =>
      inEveryLocale(`/l/${slug}`, {
        lastModified: updated_at,
        changeFrequency: "daily",
        priority: 0.8,
      }),
    ),
    ...items.flatMap(({ slug, updated_at }) =>
      inEveryLocale(`/i/${slug}`, {
        lastModified: updated_at,
        changeFrequency: "weekly",
        priority: 0.6,
      }),
    ),
  ]
}

function inEveryLocale(
  path: string,
  entry: Omit<MetadataRoute.Sitemap[number], "url">,
): MetadataRoute.Sitemap {
  return routing.locales.map((locale) => ({ url: `${BASE_URL}/${locale}${path}`, ...entry }))
}

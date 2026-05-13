import type { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";
import { routing } from "@/i18n/routing";

const BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://sell.erid.dev";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = await createClient();

  // Fetch public lists
  const { data: lists } = await supabase
    .from("lists")
    .select("slug, updated_at")
    .eq("is_public", true);

  // Fetch items that belong to at least one public list
  const { data: itemRows } = await supabase.rpc("search_items", {
    query: null,
    list_slug: null,
  });

  const entries: MetadataRoute.Sitemap = [];

  // Root locale pages
  for (const locale of routing.locales) {
    entries.push({
      url: `${BASE_URL}/${locale}`,
      changeFrequency: "daily",
      priority: 1.0,
    });
  }

  // List pages
  for (const list of lists ?? []) {
    for (const locale of routing.locales) {
      entries.push({
        url: `${BASE_URL}/${locale}/l/${list.slug}`,
        lastModified: list.updated_at,
        changeFrequency: "daily",
        priority: 0.8,
      });
    }
  }

  // Item pages
  for (const item of (itemRows as { slug: string; updated_at: string }[]) ?? []) {
    for (const locale of routing.locales) {
      entries.push({
        url: `${BASE_URL}/${locale}/i/${item.slug}`,
        lastModified: item.updated_at,
        changeFrequency: "weekly",
        priority: 0.6,
      });
    }
  }

  return entries;
}

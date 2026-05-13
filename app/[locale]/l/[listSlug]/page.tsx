import { notFound } from "next/navigation";
import { setRequestLocale, getTranslations } from "next-intl/server";
import {
  getPublicListBySlug,
  searchItems,
  getCategories,
  getTags,
} from "@/lib/catalog/queries";
import { parseFilters } from "@/lib/catalog/filters";
import { CatalogShell } from "@/components/catalog/catalog-shell";
import type { Metadata } from "next";

type Props = {
  params: Promise<{ locale: string; listSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { listSlug, locale } = await params;
  const list = await getPublicListBySlug(listSlug);
  if (!list) return {};

  const t = await getTranslations({ locale, namespace: "home" });

  return {
    title: list.name,
    description: list.description ?? t("subtitle"),
    openGraph: {
      title: list.name,
      description: list.description ?? undefined,
      type: "website",
    },
    twitter: {
      card: "summary",
      title: list.name,
      description: list.description ?? undefined,
    },
  };
}

export default async function ListPage({ params, searchParams }: Props) {
  const { locale, listSlug } = await params;
  setRequestLocale(locale);

  const sp = await searchParams;
  const list = await getPublicListBySlug(listSlug);
  if (!list) notFound();

  const filters = parseFilters(sp);

  // Apply show_sold_items list setting: if list hides sold, force showSold off
  const effectiveFilters = {
    ...filters,
    showSold: list.show_sold_items ? filters.showSold : false,
  };

  const [initialItems, categories, tags] = await Promise.all([
    searchItems({ listSlug, filters: effectiveFilters }),
    getCategories(),
    getTags(),
  ]);

  return (
    <div>
      {/* List header */}
      <div className="border-b bg-background">
        <div className="container mx-auto px-4 py-6">
          <h1 className="text-2xl font-bold tracking-tight">{list.name}</h1>
          {list.description && (
            <p className="mt-1 text-muted-foreground">{list.description}</p>
          )}
          <p className="mt-2 text-sm text-muted-foreground">
            {list.item_count} item{list.item_count !== 1 ? "s" : ""}
          </p>
        </div>
      </div>

      <CatalogShell
        listSlug={listSlug}
        listShowSoldItems={list.show_sold_items}
        initialItems={initialItems}
        initialFilters={effectiveFilters}
        categories={categories}
        tags={tags}
      />
    </div>
  );
}

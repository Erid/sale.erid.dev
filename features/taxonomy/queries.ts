import "server-only"
import type { Category, Tag } from "@/lib/catalog/types"
import { createClient } from "@/lib/supabase/server"
import type { TaxonomyKind } from "./schema"

/** One category or tag, with how many items use it. */
export interface TermRow {
  id: string
  name: string
  name_en: string
  slug: string
  item_count: number
}

export async function getCategories(): Promise<Category[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, name_en, slug")
    .order("name")
  if (error) throw error
  return data
}

export async function getTags(): Promise<Tag[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("tags")
    .select("id, name, name_en, slug")
    .order("name")
  if (error) throw error
  return data
}

export async function getTermRows(kind: TaxonomyKind): Promise<TermRow[]> {
  const supabase = await createClient()
  const { data, error } =
    kind === "categories"
      ? await supabase
          .from("categories")
          .select("id, name, name_en, slug, usage:items(count)")
          .order("name")
      : await supabase
          .from("tags")
          .select("id, name, name_en, slug, usage:item_tags(count)")
          .order("name")
  if (error) throw error

  return data.map(({ usage, ...term }) => ({ ...term, item_count: usage[0]?.count ?? 0 }))
}

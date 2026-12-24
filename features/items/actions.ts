"use server"

import { revalidatePath } from "next/cache"
import { getTranslations } from "next-intl/server"
import { slugify } from "@/lib/slug"
import { createClient } from "@/lib/supabase/server"
import { importPhoto } from "./import-photo"
import { csvRowSchema, itemSchema, type CsvRow, type ItemInput } from "./schema"

// Row-level security lets only signed-in sellers write items and photos.

type Supabase = Awaited<ReturnType<typeof createClient>>

export interface ImportedRow {
  imported: boolean
  /** Why the row was skipped or which photos are missing, in the seller's language. */
  problems: string[]
}

type SaveItemResult =
  { id: string; error?: undefined } | { id?: undefined; error: "slugTaken" | "failed" }

/** Creates an item, or updates `existingId`, together with its tags and collections. */
export async function saveItem(input: ItemInput, existingId?: string): Promise<SaveItemResult> {
  const parsed = itemSchema.safeParse(input)
  if (!parsed.success) return { error: "failed" }

  const { tag_ids, list_ids, ...item } = parsed.data
  const supabase = await createClient()
  const { data: id, error } = await supabase.rpc("save_item", {
    item_data: {
      ...item,
      name_en: item.name_en || null,
      description: item.description || null,
      description_en: item.description_en || null,
      location_area: item.location_area || null,
      comparison_url: item.comparison_url || null,
      comparison_price: item.comparison_price === "" ? null : item.comparison_price,
    },
    tag_ids,
    list_ids,
    existing_id: existingId,
  })
  if (error) {
    if (error.code === "23505") return { error: "slugTaken" }
    console.error("Saving an item failed", error)
    return { error: "failed" }
  }

  revalidatePath("/[locale]", "layout")
  return { id }
}

/** Deletes an item with its photos, and with its requests and sales. */
export async function deleteItem(id: string): Promise<{ error?: "failed" }> {
  const supabase = await createClient()
  const { data: images, error: readError } = await supabase
    .from("item_images")
    .select("storage_path")
    .eq("item_id", id)
  const { error } = readError
    ? { error: readError }
    : await supabase.from("items").delete().eq("id", id)
  if (error) {
    console.error("Deleting an item failed", error)
    return { error: "failed" }
  }

  // Files go last: a leftover file is harmless, but an item that lost its photos is not.
  if (images?.length) {
    const { error: filesError } = await supabase.storage
      .from("item-images")
      .remove(images.map((image) => image.storage_path))
    if (filesError) console.error("Deleting an item's photos failed", filesError)
  }

  revalidatePath("/[locale]", "layout")
  return {}
}

/**
 * Creates one item per row and answers for each, in the same order. Send a few rows at a time: the
 * server has 20 seconds to answer, and it downloads the photos meanwhile.
 */
export async function importItems(rows: CsvRow[]): Promise<ImportedRow[]> {
  const supabase = await createClient()
  const t = await getTranslations("admin.itemsImport.errors")

  // One by one, so rows with the same name get different addresses.
  const created: CreatedItem[] = []
  for (const row of rows) created.push(await createItem(supabase, row))

  const results = await Promise.all(
    created.map(async (item): Promise<ImportedRow> => {
      if (item.problem !== undefined) return { imported: false, problems: [item.problem] }
      const photos = await Promise.all(
        item.photoUrls.map((url, index) => importPhoto(supabase, item.id, url, index)),
      )
      const problems = photos.flatMap((problem, index) =>
        problem ? [t("image", { number: index + 1, reason: t(problem) })] : [],
      )
      return { imported: true, problems }
    }),
  )

  revalidatePath("/[locale]", "layout")
  return results
}

type CreatedItem = { id: string; photoUrls: string[]; problem?: undefined } | { problem: string }

async function createItem(supabase: Supabase, row: CsvRow): Promise<CreatedItem> {
  const t = await getTranslations("admin.itemsImport.errors")
  const tValidation = await getTranslations("validation")

  const parsed = csvRowSchema.safeParse(row)
  if (!parsed.success) {
    const key = parsed.error.issues[0].message as Parameters<typeof tValidation>[0]
    return { problem: tValidation.has(key) ? tValidation(key) : t("invalidRow") }
  }
  const { image_url, ...values } = parsed.data
  const slug = slugify(values.name)
  if (!slug) return { problem: t("slugEmpty") }

  const { data, error } = await supabase
    .from("items")
    .insert({ ...values, slug: await freeSlug(supabase, slug) })
    .select("id")
    .single()
  if (error) {
    console.error("Importing an item failed", error)
    return { problem: t("insertFailed") }
  }

  const photoUrls = image_url.split("|").flatMap((url) => url.trim() || [])
  return { id: data.id, photoUrls }
}

/** The address itself or, when an item already has it, the address with the next free number. */
async function freeSlug(supabase: Supabase, slug: string): Promise<string> {
  const { data, error } = await supabase
    .from("items")
    .select("slug")
    .or(`slug.eq.${slug},slug.like.${slug}-%`)
  if (error) {
    // The insert then reports the address if it turns out to be taken.
    console.error("Reading item addresses failed", error)
    return slug
  }

  const taken = new Set(data.map((item) => item.slug))
  if (!taken.has(slug)) return slug
  let number = 2
  while (taken.has(`${slug}-${number}`)) number++
  return `${slug}-${number}`
}

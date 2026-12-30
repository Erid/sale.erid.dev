"use server"

import { failed } from "@/lib/failed"
import { refreshPages } from "@/lib/refresh-pages"
import { createClient } from "@/lib/supabase/server"
import { collectionSchema, type CollectionInput } from "./schema"

type SaveCollectionResult =
  { id: string; error?: undefined } | { id?: undefined; error: "slugTaken" | "failed" }

/**
 * Creates a collection, or updates `existingId`. The database saves the details, phone and ordered
 * items together, and lets only signed-in sellers call the function.
 */
export async function saveCollection(
  input: CollectionInput,
  existingId?: string,
): Promise<SaveCollectionResult> {
  const parsed = collectionSchema.safeParse(input)
  if (!parsed.success) return { error: "failed" }

  const { item_ids, ...list } = parsed.data
  const supabase = await createClient()
  const { data: id, error } = await supabase.rpc("save_list", {
    list_data: { ...list, description: list.description || null },
    item_ids,
    existing_id: existingId,
  })
  if (error) {
    if (error.code === "23505") return { error: "slugTaken" }
    return failed("Saving a collection failed", error)
  }

  refreshPages()
  return { id }
}

/** Deletes the collection. Its items stay in the inventory. */
export async function deleteCollection(id: string): Promise<{ error?: "failed" }> {
  const supabase = await createClient()
  const { error } = await supabase.from("lists").delete().eq("id", id)
  if (error) return failed("Deleting a collection failed", error)

  refreshPages()
  return {}
}

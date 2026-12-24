"use server"

import { revalidatePath } from "next/cache"
import { listSchema, type ListInput } from "@/lib/admin/schemas"
import { createClient } from "@/lib/supabase/server"

type SaveCollectionResult =
  { id: string; error?: undefined } | { id?: undefined; error: "slugTaken" | "failed" }

/**
 * Creates a collection, or updates `existingId`. The database saves the details, phone and ordered
 * items together, and lets only signed-in sellers call the function.
 */
export async function saveCollection(
  input: ListInput,
  existingId?: string,
): Promise<SaveCollectionResult> {
  const parsed = listSchema.safeParse(input)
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
    console.error("Saving a collection failed", error)
    return { error: "failed" }
  }

  revalidatePath("/[locale]", "layout")
  return { id }
}

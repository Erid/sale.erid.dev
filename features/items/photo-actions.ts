"use server"

import { revalidatePath } from "next/cache"
import type { ItemImage } from "@/lib/catalog/types"
import { createClient } from "@/lib/supabase/server"
import { photoSchema, type PhotoInput } from "./schema"

// Row-level security lets only signed-in sellers write photos.

type Result = { error?: "failed" }

/** Adds an uploaded photo after the item's others. The first one becomes the main photo. */
export async function addPhoto(
  input: PhotoInput,
): Promise<{ photo: ItemImage; error?: undefined } | { photo?: undefined; error: "failed" }> {
  const parsed = photoSchema.safeParse(input)
  if (!parsed.success) return { error: "failed" }

  const supabase = await createClient()
  const { data: last, error: readError } = await supabase
    .from("item_images")
    .select("sort_order")
    .eq("item_id", parsed.data.item_id)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle()
  if (readError) return failed("Reading an item's photos failed", readError)

  const { data: photo, error } = await supabase
    .from("item_images")
    .insert({ ...parsed.data, sort_order: last ? last.sort_order + 1 : 0, is_primary: !last })
    .select("*")
    .single()
  if (error) return failed("Adding a photo failed", error)

  revalidatePath("/[locale]", "layout")
  return { photo }
}

export async function describePhoto(id: string, altText: string): Promise<Result> {
  const supabase = await createClient()
  const { error } = await supabase
    .from("item_images")
    .update({ alt_text: altText.trim() || null })
    .eq("id", id)
  if (error) return failed("Describing a photo failed", error)

  revalidatePath("/[locale]", "layout")
  return {}
}

export async function setMainPhoto(id: string): Promise<Result> {
  const supabase = await createClient()
  // The new one goes first, so the item always has a main photo.
  const { data: photo, error } = await supabase
    .from("item_images")
    .update({ is_primary: true })
    .eq("id", id)
    .select("item_id")
    .single()
  if (error) return failed("Setting the main photo failed", error)

  const { error: othersError } = await supabase
    .from("item_images")
    .update({ is_primary: false })
    .eq("item_id", photo.item_id)
    .neq("id", id)
  if (othersError) return failed("Unsetting the old main photo failed", othersError)

  revalidatePath("/[locale]", "layout")
  return {}
}

/** Saves the order of an item's photos, given all their ids. */
export async function sortPhotos(ids: string[]): Promise<Result> {
  const supabase = await createClient()
  const results = await Promise.all(
    ids.map((id, index) => supabase.from("item_images").update({ sort_order: index }).eq("id", id)),
  )
  const error = results.find((result) => result.error)?.error
  if (error) return failed("Sorting photos failed", error)

  revalidatePath("/[locale]", "layout")
  return {}
}

/** Deletes a photo. If it was the main one, the first of the rest takes its place. */
export async function deletePhoto(id: string): Promise<Result> {
  const supabase = await createClient()
  const { data: photo, error } = await supabase
    .from("item_images")
    .delete()
    .eq("id", id)
    .select("item_id, storage_path, is_primary")
    .single()
  if (error) return failed("Deleting a photo failed", error)

  if (photo.is_primary) {
    const { data: next } = await supabase
      .from("item_images")
      .select("id")
      .eq("item_id", photo.item_id)
      .order("sort_order")
      .limit(1)
      .maybeSingle()
    if (next) await setMainPhoto(next.id)
  }

  // The file goes last: a leftover file is harmless, but a photo without its file is not.
  const { error: fileError } = await supabase.storage
    .from("item-images")
    .remove([photo.storage_path])
  if (fileError) console.error("Deleting a photo's file failed", fileError)

  revalidatePath("/[locale]", "layout")
  return {}
}

function failed(message: string, error: unknown): { error: "failed" } {
  console.error(message, error)
  return { error: "failed" }
}

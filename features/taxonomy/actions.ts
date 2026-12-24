"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { taxonomyKindSchema, termSchema, type TaxonomyKind, type TermInput } from "./schema"

// Row-level security lets only signed-in sellers write to these tables.

/** Creates a category or tag, or updates `existingId`. */
export async function saveTerm(
  kind: TaxonomyKind,
  input: TermInput,
  existingId?: string,
): Promise<{ error?: "slugTaken" | "failed" }> {
  const table = taxonomyKindSchema.parse(kind)
  const parsed = termSchema.safeParse(input)
  if (!parsed.success) return { error: "failed" }

  const supabase = await createClient()
  const { error } = existingId
    ? await supabase.from(table).update(parsed.data).eq("id", existingId)
    : await supabase.from(table).insert(parsed.data)
  if (error) {
    if (error.code === "23505") return { error: "slugTaken" }
    console.error(`Saving to ${table} failed`, error)
    return { error: "failed" }
  }

  revalidatePath("/[locale]", "layout")
  return {}
}

/** Deletes a category or tag. Items that used it stay, without it. */
export async function deleteTerm(kind: TaxonomyKind, id: string): Promise<{ error?: "failed" }> {
  const table = taxonomyKindSchema.parse(kind)
  const supabase = await createClient()
  const { error } = await supabase.from(table).delete().eq("id", id)
  if (error) {
    console.error(`Deleting from ${table} failed`, error)
    return { error: "failed" }
  }

  revalidatePath("/[locale]", "layout")
  return {}
}

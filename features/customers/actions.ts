"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { getCustomerOptions, type CustomerOption } from "./queries"
import { customerSchema, type CustomerInput } from "./schema"

// Row-level security lets only signed-in sellers read or write customers.

/** Creates a customer, or updates `existingId`. */
export async function saveCustomer(
  input: CustomerInput,
  existingId?: string,
): Promise<{ id: string; error?: undefined } | { error: "phoneTaken" | "failed" }> {
  const parsed = customerSchema.safeParse(input)
  if (!parsed.success) return { error: "failed" }

  const supabase = await createClient()
  const values = { ...parsed.data, notes: parsed.data.notes || null }
  const { data, error } = await (
    existingId
      ? supabase.from("customers").update(values).eq("id", existingId)
      : supabase.from("customers").insert(values)
  )
    .select("id")
    .single()
  if (error) {
    if (error.code === "23505") return { error: "phoneTaken" }
    console.error("Saving a customer failed", error)
    return { error: "failed" }
  }

  revalidatePath("/[locale]", "layout")
  return { id: data.id }
}

/** Deletes a customer. The database refuses while they have requests or sales, so history is kept. */
export async function deleteCustomer(id: string): Promise<{ error?: "hasHistory" | "failed" }> {
  const supabase = await createClient()
  const { error } = await supabase.from("customers").delete().eq("id", id)
  if (error) {
    if (error.code === "23503") return { error: "hasHistory" }
    console.error("Deleting a customer failed", error)
    return { error: "failed" }
  }

  revalidatePath("/[locale]", "layout")
  return {}
}

/** Lets the customer picker search while the seller types. */
export async function searchCustomers(search: string): Promise<CustomerOption[]> {
  return getCustomerOptions(search)
}

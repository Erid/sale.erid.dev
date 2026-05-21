"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import type { AvailabilityStatus, PaymentStatus, FulfillmentStatus, ItemRequest } from "@/lib/catalog/types"
import { z } from "zod"

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function requireAuth() {
  const supabase = await createClient()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()
  if (error || !user) throw new Error("Unauthorized")
  return { supabase, user }
}

// ---------------------------------------------------------------------------
// Status update actions
// ---------------------------------------------------------------------------

export async function updateAvailabilityStatus(
  itemId: string,
  status: AvailabilityStatus
): Promise<{ error?: string }> {
  try {
    const { supabase } = await requireAuth()
    const { error } = await supabase
      .from("items")
      .update({ availability_status: status })
      .eq("id", itemId)
    if (error) return { error: error.message }
    revalidatePath(`/[locale]/i/[itemSlug]`, "page")
    return {}
  } catch {
    return { error: "Unauthorized" }
  }
}

export async function updatePaymentStatus(
  itemId: string,
  status: PaymentStatus
): Promise<{ error?: string }> {
  try {
    const { supabase } = await requireAuth()
    const { error } = await supabase
      .from("items")
      .update({ payment_status: status })
      .eq("id", itemId)
    if (error) return { error: error.message }
    revalidatePath(`/[locale]/i/[itemSlug]`, "page")
    return {}
  } catch {
    return { error: "Unauthorized" }
  }
}

export async function updateFulfillmentStatus(
  itemId: string,
  status: FulfillmentStatus
): Promise<{ error?: string }> {
  try {
    const { supabase } = await requireAuth()
    const { error } = await supabase
      .from("items")
      .update({ fulfillment_status: status })
      .eq("id", itemId)
    if (error) return { error: error.message }
    revalidatePath(`/[locale]/i/[itemSlug]`, "page")
    return {}
  } catch {
    return { error: "Unauthorized" }
  }
}

// ---------------------------------------------------------------------------
// Request creation
// ---------------------------------------------------------------------------

const createRequestSchema = z.object({
  itemId: z.string().uuid(),
  requesterName: z.string().min(1, "Name is required").max(200),
  requesterPhone: z
    .string()
    .regex(/^[0-9+\s\-().]{7,25}$/, "Enter a valid phone number"),
  notes: z.string().max(500).optional(),
})

export async function createItemRequest(input: {
  itemId: string
  requesterName: string
  requesterPhone: string
  notes?: string
}): Promise<{ error?: string }> {
  const parsed = createRequestSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" }
  }

  try {
    const { supabase } = await requireAuth()

    // Insert request
    const { error: reqError } = await supabase.from("item_requests").insert({
      item_id: parsed.data.itemId,
      requester_name: parsed.data.requesterName,
      requester_phone: parsed.data.requesterPhone,
      notes: parsed.data.notes ?? null,
      status: "open",
    })
    if (reqError) return { error: reqError.message }

    // Update item availability
    const { error: itemError } = await supabase
      .from("items")
      .update({ availability_status: "requested" })
      .eq("id", parsed.data.itemId)
    if (itemError) return { error: itemError.message }

    revalidatePath(`/[locale]/i/[itemSlug]`, "page")
    return {}
  } catch {
    return { error: "Unauthorized" }
  }
}

// ---------------------------------------------------------------------------
// Fetch latest request for an item (server helper)
// ---------------------------------------------------------------------------

export async function getLatestRequest(
  itemId: string
): Promise<ItemRequest | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from("item_requests")
    .select("*")
    .eq("item_id", itemId)
    .order("created_at", { ascending: false })
    .limit(1)
    .single()

  return (data as ItemRequest) ?? null
}

"use server"

import { revalidatePath } from "next/cache"
import { getTranslations } from "next-intl/server"
import { createClient } from "@/lib/supabase/server"
import type { CustomerItem, PaymentStatus, FulfillmentStatus } from "@/lib/catalog/types"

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

type SaleError =
  | "alreadyRequested"
  | "customerRequired"
  | "notFound"
  | "refundIncomplete"
  | "unauthorized"
  | "failed"

/** An error in the seller's language. `cause` is only logged, because it is written for developers. */
async function saleError(key: SaleError, cause?: unknown): Promise<{ error: string }> {
  if (cause) console.error("Sale action failed", cause)
  const t = await getTranslations("admin.saleErrors")
  return { error: t(key) }
}

function revalidateItemAndAdmin() {
  revalidatePath("/[locale]/admin", "page")
  revalidatePath("/[locale]/i/[itemSlug]", "page")
  revalidatePath("/[locale]/admin/items", "page")
  revalidatePath("/[locale]/admin/customers", "page")
  revalidatePath("/[locale]/admin/sales", "page")
}

// ---------------------------------------------------------------------------
// Request an item — upserts customer by phone, creates open customer_items row
// Uses the request_item Postgres RPC for atomicity.
// ---------------------------------------------------------------------------

export async function requestItem(input: {
  itemId: string
  // Existing customer
  customerId?: string
  // New / inline customer
  customerName?: string
  customerPhone?: string
  customerNotes?: string
  // Request-level notes
  notes?: string
}): Promise<{ recordId?: string; customerId?: string; error?: string }> {
  try {
    const { supabase } = await requireAuth()

    if (input.customerId) {
      // Use existing customer — insert directly
      const { data, error } = await supabase
        .from("customer_items")
        .insert({
          item_id: input.itemId,
          customer_id: input.customerId,
          notes: input.notes ?? null,
        })
        .select("id")
        .single()

      if (error) {
        if (error.code === "23505") return saleError("alreadyRequested")
        return saleError("failed", error)
      }
      revalidateItemAndAdmin()
      revalidatePath(`/[locale]/admin/customers/${input.customerId}`, "page")
      return { recordId: data.id, customerId: input.customerId }
    }

    // New customer via RPC
    if (!input.customerName || !input.customerPhone) {
      return saleError("customerRequired")
    }

    const { data, error } = await supabase.rpc("request_item", {
      p_item_id: input.itemId,
      p_phone: input.customerPhone.trim(),
      p_name: input.customerName.trim(),
      p_notes: input.customerNotes?.trim() ?? undefined,
      p_req_notes: input.notes?.trim() ?? undefined,
    })

    if (error) {
      if (error.code === "23505") return saleError("alreadyRequested")
      return saleError("failed", error)
    }

    revalidateItemAndAdmin()
    return { recordId: data as string }
  } catch {
    return saleError("unauthorized")
  }
}

// ---------------------------------------------------------------------------
// Cancel a request — puts item back on stock, preserves history
// ---------------------------------------------------------------------------

export async function cancelRequest(customerItemId: string): Promise<{ error?: string }> {
  try {
    const { supabase } = await requireAuth()
    const { error } = await supabase
      .from("customer_items")
      .update({ state: "cancelled", cancelled_at: new Date().toISOString() })
      .eq("id", customerItemId)

    if (error) return saleError("failed", error)
    revalidateItemAndAdmin()
    return {}
  } catch {
    return saleError("unauthorized")
  }
}

// ---------------------------------------------------------------------------
// Mark sold — transitions an open record to sold and auto-sets paid+delivered.
// For direct sales with no prior request, also accepts itemId+customerId.
// ---------------------------------------------------------------------------

export async function markSold(input: {
  customerItemId?: string
  // For direct sales without a prior request:
  itemId?: string
  customerId?: string
}): Promise<{ error?: string }> {
  try {
    const { supabase } = await requireAuth()
    const now = new Date().toISOString()

    if (input.customerItemId) {
      const { error } = await supabase
        .from("customer_items")
        .update({
          state: "sold",
          sold_at: now,
          payment_status: "paid",
          paid_at: now,
          fulfillment_status: "delivered",
          delivered_at: now,
        })
        .eq("id", input.customerItemId)
      if (error) return saleError("failed", error)
    } else if (input.itemId && input.customerId) {
      // Direct sale: create a new sold record (skipping the open state)
      const { error } = await supabase.from("customer_items").insert({
        item_id: input.itemId,
        customer_id: input.customerId,
        state: "sold",
        sold_at: now,
        payment_status: "paid",
        paid_at: now,
        fulfillment_status: "delivered",
        delivered_at: now,
      })
      if (error) return saleError("failed", error)
    } else {
      return saleError("failed", "markSold needs customerItemId, or itemId and customerId")
    }

    revalidateItemAndAdmin()
    return {}
  } catch {
    return saleError("unauthorized")
  }
}

// ---------------------------------------------------------------------------
// Refund a completed sale — transitions sold→refunded, returns item to stock.
// Only valid on records that are sold+paid+delivered.
// ---------------------------------------------------------------------------

export async function refundSale(customerItemId: string): Promise<{ error?: string }> {
  try {
    const { supabase } = await requireAuth()

    // Fetch the record first to verify it is eligible
    const { data: record, error: fetchError } = await supabase
      .from("customer_items")
      .select("id, state, payment_status, fulfillment_status")
      .eq("id", customerItemId)
      .single()

    if (fetchError || !record) return saleError("notFound")

    if (
      record.state !== "sold" ||
      record.payment_status !== "paid" ||
      record.fulfillment_status !== "delivered"
    ) {
      return saleError("refundIncomplete")
    }

    const { error } = await supabase
      .from("customer_items")
      .update({
        state: "refunded",
        refunded_at: new Date().toISOString(),
      })
      .eq("id", customerItemId)

    if (error) return saleError("failed", error)
    revalidateItemAndAdmin()
    return {}
  } catch {
    return saleError("unauthorized")
  }
}

// ---------------------------------------------------------------------------
// Set payment status on a customer_items record.
// If both paid AND delivered, auto-advance state to 'sold'.
// ---------------------------------------------------------------------------

export async function setPaymentStatus(
  customerItemId: string,
  status: PaymentStatus,
): Promise<{ error?: string }> {
  try {
    const { supabase } = await requireAuth()

    // Fetch current record to check fulfillment_status
    const { data: record, error: fetchError } = await supabase
      .from("customer_items")
      .select("id, state, fulfillment_status")
      .eq("id", customerItemId)
      .single()

    if (fetchError || !record) return saleError("notFound")

    const now = new Date().toISOString()
    const shouldAutoSold =
      status === "paid" && record.fulfillment_status === "delivered" && record.state === "open"

    const { error } = await supabase
      .from("customer_items")
      .update({
        payment_status: status,
        paid_at: status === "paid" ? now : null,
        ...(shouldAutoSold ? { state: "sold", sold_at: now } : {}),
      })
      .eq("id", customerItemId)

    if (error) return saleError("failed", error)
    revalidateItemAndAdmin()
    return {}
  } catch {
    return saleError("unauthorized")
  }
}

// ---------------------------------------------------------------------------
// Set fulfillment status on a customer_items record.
// If both paid AND delivered, auto-advance state to 'sold'.
// ---------------------------------------------------------------------------

export async function setFulfillmentStatus(
  customerItemId: string,
  status: FulfillmentStatus,
): Promise<{ error?: string }> {
  try {
    const { supabase } = await requireAuth()

    // Fetch current record to check payment_status
    const { data: record, error: fetchError } = await supabase
      .from("customer_items")
      .select("id, state, payment_status")
      .eq("id", customerItemId)
      .single()

    if (fetchError || !record) return saleError("notFound")

    const now = new Date().toISOString()
    const shouldAutoSold =
      status === "delivered" && record.payment_status === "paid" && record.state === "open"

    const { error } = await supabase
      .from("customer_items")
      .update({
        fulfillment_status: status,
        delivered_at: status === "delivered" ? now : null,
        ...(shouldAutoSold ? { state: "sold", sold_at: now } : {}),
      })
      .eq("id", customerItemId)

    if (error) return saleError("failed", error)
    revalidateItemAndAdmin()
    return {}
  } catch {
    return saleError("unauthorized")
  }
}

// ---------------------------------------------------------------------------
// Get active record for an item (open or sold-but-not-closed)
// Returns the latest open or sold record with customer joined.
// ---------------------------------------------------------------------------

export async function getActiveRecord(itemId: string): Promise<CustomerItem | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from("customer_items")
    .select(
      "id, item_id, customer_id, state, payment_status, fulfillment_status, notes, requested_at, sold_at, cancelled_at, paid_at, delivered_at, refunded_at, customers(id, name, phone, notes, created_at, updated_at)",
    )
    .eq("item_id", itemId)
    .in("state", ["open", "sold"])
    .order("requested_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!data) return null

  // Flatten nested customer join into .customer field
  const { customers, ...rest } = data as typeof data & {
    customers: unknown
  }
  return { ...rest, customer: customers } as unknown as CustomerItem
}

// ---------------------------------------------------------------------------
// Get full history for an item — all records all states, customer joined.
// Admin-only (used by item page history panel).
// ---------------------------------------------------------------------------

export async function getItemHistory(itemId: string): Promise<CustomerItem[]> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return []

  const { data } = await supabase
    .from("customer_items")
    .select(
      "id, item_id, customer_id, state, payment_status, fulfillment_status, notes, requested_at, sold_at, cancelled_at, paid_at, delivered_at, refunded_at, customers(id, name, phone, notes, created_at, updated_at)",
    )
    .eq("item_id", itemId)
    .order("requested_at", { ascending: false })

  return ((data ?? []) as unknown[]).map((r) => {
    const row = r as Record<string, unknown>
    const { customers, ...rest } = row
    return { ...rest, customer: customers } as unknown as CustomerItem
  })
}

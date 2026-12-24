"use server"

import { revalidatePath } from "next/cache"
import type { CustomerItem, FulfillmentStatus, PaymentStatus } from "@/lib/catalog/types"
import { createClient } from "@/lib/supabase/server"
import { isComplete } from "./progress"
import { requestSchema, type RequestInput, type SaleError } from "./schema"

// Row-level security lets only signed-in sellers read or write requests and sales. A database
// trigger keeps the item's status in step with them.

type Result = { error?: SaleError }

/** Records that a customer, existing or new, asked for an item. */
export async function requestItem(input: RequestInput): Promise<Result> {
  const parsed = requestSchema.safeParse(input)
  if (!parsed.success) return { error: "failed" }
  const { item_id, customer, notes } = parsed.data

  const supabase = await createClient()
  const { data: item, error: itemError } = await supabase
    .from("items")
    .select("availability_status")
    .eq("id", item_id)
    .single()
  if (itemError) return failed("Reading the requested item failed", itemError)
  if (item.availability_status === "sold") return outdated("alreadySold")

  if (!("id" in customer)) {
    // request_item renames whoever has the phone, so make sure nobody does.
    const { data: owner, error } = await supabase
      .from("customers")
      .select("id")
      .eq("phone", customer.phone)
      .maybeSingle()
    if (error) return failed("Looking up a phone failed", error)
    if (owner) return { error: "phoneTaken" }
  }

  const { error } =
    "id" in customer
      ? await supabase
          .from("customer_items")
          .insert({ item_id, customer_id: customer.id, notes: notes || null })
      : await supabase.rpc("request_item", {
          p_item_id: item_id,
          p_phone: customer.phone,
          p_name: customer.name,
          p_notes: customer.notes || undefined,
          p_req_notes: notes || undefined,
        })
  if (error?.code === "23505") return outdated("alreadyRequested")
  if (error) return failed("Requesting an item failed", error)

  revalidatePath("/[locale]", "layout")
  return {}
}

/** Returns the item to stock and keeps the record. A completed sale has to be refunded instead. */
export async function cancelRequest(id: string): Promise<Result> {
  return updateSale(id, (sale, now) =>
    isActive(sale) && !isComplete(sale) ? { state: "cancelled", cancelled_at: now } : null,
  )
}

/** Turns a request into a sale that is paid and delivered. */
export async function markSold(id: string): Promise<Result> {
  return updateSale(id, (sale, now) =>
    sale.state === "open"
      ? {
          state: "sold",
          sold_at: now,
          payment_status: "paid",
          paid_at: sale.paid_at ?? now,
          fulfillment_status: "delivered",
          delivered_at: sale.delivered_at ?? now,
        }
      : null,
  )
}

/** Returns the item of a completed sale to stock and keeps the record. */
export async function refundSale(id: string): Promise<Result> {
  return updateSale(id, (sale, now) =>
    isComplete(sale) ? { state: "refunded", refunded_at: now } : null,
  )
}

/** Payment of an already delivered request also makes it a sale. */
export async function setPaymentStatus(id: string, status: PaymentStatus): Promise<Result> {
  return updateSale(id, (sale, now) => {
    if (!isActive(sale)) return null
    const closes =
      sale.state === "open" && status === "paid" && sale.fulfillment_status === "delivered"
    return {
      payment_status: status,
      paid_at: status === "paid" ? (sale.paid_at ?? now) : null,
      ...(closes && { state: "sold", sold_at: now }),
    }
  })
}

/** Delivery of an already paid request also makes it a sale. */
export async function setFulfillmentStatus(id: string, status: FulfillmentStatus): Promise<Result> {
  return updateSale(id, (sale, now) => {
    if (!isActive(sale)) return null
    const closes = sale.state === "open" && status === "delivered" && sale.payment_status === "paid"
    return {
      fulfillment_status: status,
      delivered_at: status === "delivered" ? (sale.delivered_at ?? now) : null,
      ...(closes && { state: "sold", sold_at: now }),
    }
  })
}

/**
 * Marks an item sold, or available again, without recording a customer. This is the only code that
 * writes the status itself: with no request or sale, the trigger has nothing to derive it from.
 */
export async function setSoldWithoutCustomer(itemId: string, sold: boolean): Promise<Result> {
  const supabase = await createClient()
  const { count, error: readError } = await supabase
    .from("customer_items")
    .select("id", { count: "exact", head: true })
    .eq("item_id", itemId)
    .in("state", ["open", "sold"])
  if (readError) return failed("Reading an item's sales failed", readError)
  if (count) return outdated("changed")

  const { error } = await supabase
    .from("items")
    .update({ availability_status: sold ? "sold" : "available" })
    .eq("id", itemId)
  if (error) return failed("Changing an item's status failed", error)

  revalidatePath("/[locale]", "layout")
  return {}
}

type Sale = Pick<
  CustomerItem,
  "state" | "payment_status" | "fulfillment_status" | "paid_at" | "delivered_at"
>

/**
 * Changes a sale if `change` allows it for the sale's status at this moment. The seller may be
 * looking at an outdated screen, and must not cancel what someone else has just completed.
 */
async function updateSale(
  id: string,
  change: (sale: Sale, now: string) => Partial<Omit<CustomerItem, "item" | "customer">> | null,
): Promise<Result> {
  const supabase = await createClient()
  const { data, error: readError } = await supabase
    .from("customer_items")
    .select("state, payment_status, fulfillment_status, paid_at, delivered_at")
    .eq("id", id)
    .maybeSingle()
  if (readError) return failed("Reading a sale failed", readError)

  const sale = data as Sale | null
  const values = sale && change(sale, new Date().toISOString())
  if (!values) return outdated("changed")

  const { data: updated, error } = await supabase
    .from("customer_items")
    .update(values)
    .eq("id", id)
    .eq("state", sale.state)
    .eq("payment_status", sale.payment_status)
    .eq("fulfillment_status", sale.fulfillment_status)
    .select("id")
  if (error) return failed("Updating a sale failed", error)
  if (updated.length === 0) return outdated("changed")

  revalidatePath("/[locale]", "layout")
  return {}
}

function isActive(sale: Sale) {
  return sale.state === "open" || sale.state === "sold"
}

/** Reports that the screen was outdated, and refreshes it. */
function outdated(error: SaleError): Result {
  revalidatePath("/[locale]", "layout")
  return { error }
}

function failed(message: string, error: unknown): Result {
  console.error(message, error)
  return { error: "failed" }
}

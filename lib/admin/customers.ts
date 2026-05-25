"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { customerSchema, type CustomerInput } from "@/lib/admin/schemas"
import type { Customer, CustomerItem } from "@/lib/catalog/types"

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
// Customer with activity counts
// ---------------------------------------------------------------------------

export interface CustomerRow extends Customer {
  active_count: number
  completed_count: number
  cancelled_count: number
  total_count: number
  last_activity_at: string | null
}

// ---------------------------------------------------------------------------
// List customers (with aggregate counts)
// ---------------------------------------------------------------------------

export async function listCustomers(search?: string): Promise<CustomerRow[]> {
  const { supabase } = await requireAuth()

  let query = supabase
    .from("customers")
    .select(
      "id, name, phone, notes, created_at, updated_at"
    )
    .order("name")

  if (search && search.trim()) {
    const s = search.trim()
    query = query.or(`name.ilike.%${s}%,phone.ilike.%${s}%`)
  }

  const { data, error } = await query
  if (error) throw error
  if (!data || data.length === 0) return []

  // Fetch activity counts for all customers in a single query
  const supabase2 = await createClient()
  const ids = data.map((c: Customer) => c.id)
  const { data: records } = await supabase2
    .from("customer_items")
    .select("customer_id, state, payment_status, fulfillment_status, requested_at")
    .in("customer_id", ids)
    .order("requested_at", { ascending: false })

  type RecordRow = {
    customer_id: string
    state: string
    payment_status: string
    fulfillment_status: string
    requested_at: string
  }

  const byCustomer = new Map<string, RecordRow[]>()
  for (const r of (records ?? []) as RecordRow[]) {
    if (!byCustomer.has(r.customer_id)) byCustomer.set(r.customer_id, [])
    byCustomer.get(r.customer_id)!.push(r)
  }

  return data.map((c: Customer) => {
    const rows = byCustomer.get(c.id) ?? []
    // active: open requests OR sold-but-incomplete (unpaid OR undelivered)
    const active = rows.filter(
      (r) =>
        r.state === "open" ||
        (r.state === "sold" &&
          !(r.payment_status === "paid" && r.fulfillment_status === "delivered"))
    )
    // completed: sold AND fully paid+delivered, plus refunded
    const completed = rows.filter(
      (r) =>
        (r.state === "sold" &&
          r.payment_status === "paid" &&
          r.fulfillment_status === "delivered") ||
        r.state === "refunded"
    )
    const cancelled = rows.filter((r) => r.state === "cancelled")
    const last = rows[0]?.requested_at ?? null

    return {
      ...c,
      active_count: active.length,
      completed_count: completed.length,
      cancelled_count: cancelled.length,
      total_count: rows.length,
      last_activity_at: last,
    }
  })
}

// ---------------------------------------------------------------------------
// Get single customer with full activity
// ---------------------------------------------------------------------------

export interface CustomerWithActivity extends Customer {
  records: CustomerItem[]
}

export async function getCustomer(
  id: string
): Promise<CustomerWithActivity | null> {
  const { supabase } = await requireAuth()

  const { data: customer, error } = await supabase
    .from("customers")
    .select("id, name, phone, notes, created_at, updated_at")
    .eq("id", id)
    .single()

  if (error || !customer) return null

  const supabase2 = await createClient()
  const { data: records } = await supabase2
    .from("customer_items")
    .select(
      "id, item_id, customer_id, state, payment_status, fulfillment_status, notes, requested_at, sold_at, cancelled_at, paid_at, delivered_at, refunded_at, items(id, name, slug, price, currency, availability_status)"
    )
    .eq("customer_id", id)
    .order("requested_at", { ascending: false })

  return {
    ...(customer as Customer),
    records: ((records ?? []) as unknown[]).map((r) => {
      const row = r as Record<string, unknown>
      const { items, ...rest } = row
      return { ...rest, item: items } as unknown as CustomerItem
    }),
  }
}

// ---------------------------------------------------------------------------
// Find customer by exact phone (for dedup in picker)
// ---------------------------------------------------------------------------

export async function findCustomerByPhone(
  phone: string
): Promise<Customer | null> {
  const { supabase } = await requireAuth()

  const { data } = await supabase
    .from("customers")
    .select("id, name, phone, notes, created_at, updated_at")
    .eq("phone", phone.trim())
    .limit(1)
    .single()

  return (data as Customer) ?? null
}

// ---------------------------------------------------------------------------
// Search customers for the picker (name or phone fragment)
// ---------------------------------------------------------------------------

export async function searchCustomers(
  q: string
): Promise<Pick<Customer, "id" | "name" | "phone">[]> {
  const { supabase } = await requireAuth()

  const { data } = await supabase
    .from("customers")
    .select("id, name, phone")
    .or(`name.ilike.%${q}%,phone.ilike.%${q}%`)
    .order("name")
    .limit(20)

  return (data ?? []) as Pick<Customer, "id" | "name" | "phone">[]
}

// ---------------------------------------------------------------------------
// Create customer
// ---------------------------------------------------------------------------

export async function createCustomer(
  input: CustomerInput
): Promise<{ data?: Customer; error?: string }> {
  const parsed = customerSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" }
  }

  try {
    const { supabase } = await requireAuth()
    const { data, error } = await supabase
      .from("customers")
      .insert({
        name: parsed.data.name,
        phone: parsed.data.phone,
        notes: parsed.data.notes ?? null,
      })
      .select("id, name, phone, notes, created_at, updated_at")
      .single()

    if (error) {
      if (error.code === "23505") return { error: "phone_taken" }
      return { error: error.message }
    }
    revalidatePath("/[locale]/admin/customers", "page")
    return { data: data as Customer }
  } catch {
    return { error: "Unauthorized" }
  }
}

// ---------------------------------------------------------------------------
// Update customer
// ---------------------------------------------------------------------------

export async function updateCustomer(
  id: string,
  input: CustomerInput
): Promise<{ error?: string }> {
  const parsed = customerSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" }
  }

  try {
    const { supabase } = await requireAuth()
    const { error } = await supabase
      .from("customers")
      .update({
        name: parsed.data.name,
        phone: parsed.data.phone,
        notes: parsed.data.notes ?? null,
      })
      .eq("id", id)

    if (error) {
      if (error.code === "23505") return { error: "phone_taken" }
      return { error: error.message }
    }
    revalidatePath("/[locale]/admin/customers", "page")
    revalidatePath(`/[locale]/admin/customers/${id}`, "page")
    return {}
  } catch {
    return { error: "Unauthorized" }
  }
}

// ---------------------------------------------------------------------------
// Delete customer (only allowed if no customer_items exist)
// ---------------------------------------------------------------------------

export async function deleteCustomer(
  id: string
): Promise<{ error?: string }> {
  try {
    const { supabase } = await requireAuth()

    // Check for existing records
    const { count } = await supabase
      .from("customer_items")
      .select("*", { count: "exact", head: true })
      .eq("customer_id", id)

    if ((count ?? 0) > 0) {
      return { error: "has_history" }
    }

    const { error } = await supabase.from("customers").delete().eq("id", id)
    if (error) return { error: error.message }

    revalidatePath("/[locale]/admin/customers", "page")
    return {}
  } catch {
    return { error: "Unauthorized" }
  }
}

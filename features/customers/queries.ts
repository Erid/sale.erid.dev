import "server-only"
import type { Customer, CustomerItem, Item } from "@/lib/catalog/types"
import { containsPattern } from "@/lib/supabase/search"
import { createClient } from "@/lib/supabase/server"
import { activityGroup } from "./activity-group"

export type CustomerOption = Pick<Customer, "id" | "name" | "phone">

export interface CustomerRow extends CustomerOption {
  active_count: number
  /** Completed and refunded sales. */
  sold_count: number
  cancelled_count: number
  last_activity_at: string | null
}

/** One item the customer requested or bought, with what the customer's page shows about it. */
export type CustomerRecord = Omit<CustomerItem, "item" | "customer"> & {
  item: Pick<Item, "name" | "slug" | "price" | "currency">
}

export interface CustomerDetails extends Customer {
  /** Newest request first. */
  records: CustomerRecord[]
}

export async function getCustomers(search: string): Promise<CustomerRow[]> {
  const supabase = await createClient()
  let query = supabase
    .from("customers")
    .select(
      "id, name, phone, customer_items(state, payment_status, fulfillment_status, requested_at)",
    )
    .order("name")
    .order("requested_at", { referencedTable: "customer_items", ascending: false })
  if (search.trim()) query = query.or(matchesNameOrPhone(search))

  const { data, error } = await query
  if (error) throw error

  return data.map(({ customer_items, ...customer }) => {
    const groups = (customer_items as CustomerItem[]).map(activityGroup)
    return {
      ...customer,
      active_count: groups.filter((group) => group === "active").length,
      sold_count: groups.filter((group) => group === "completed" || group === "refunded").length,
      cancelled_count: groups.filter((group) => group === "cancelled").length,
      last_activity_at: customer_items[0]?.requested_at ?? null,
    }
  })
}

export async function getCustomer(id: string): Promise<CustomerDetails | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("customers")
    .select("*, records:customer_items(*, item:items(name, slug, price, currency))")
    .eq("id", id)
    .order("requested_at", { referencedTable: "customer_items", ascending: false })
    .single()
  if (error) return null

  return data as CustomerDetails
}

/** The first customers that match, for choosing one while requesting an item. */
export async function getCustomerOptions(search: string): Promise<CustomerOption[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("customers")
    .select("id, name, phone")
    .or(matchesNameOrPhone(search))
    .order("name")
    .limit(20)
  if (error) throw error
  return data
}

/** Phones are stored as "+50688887777" but shown as "+506 8888-7777", so either finds the customer. */
function matchesNameOrPhone(search: string): string {
  const text = search.trim()
  const looksLikePhone = /\d/.test(text) && /^[\d\s+().-]+$/.test(text)
  const phone = looksLikePhone ? text.replace(/\D/g, "") : text
  return `name.ilike.${containsPattern(text)},phone.ilike.${containsPattern(phone)}`
}

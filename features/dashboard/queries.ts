import "server-only"
import { waitingSince } from "@/features/sales/progress"
import { NEEDS_FOLLOW_UP, type SaleRow } from "@/features/sales/queries"
import type { Currency } from "@/lib/domain"
import { createClient } from "@/lib/supabase/server"

export interface DashboardTotals {
  items: number
  available: number
  requested: number
  sold: number
  customers: number
  itemsByCurrency: Record<Currency, number>
  /** Sales that are paid. */
  collected: Record<Currency, number>
  /** Sold or delivered, but not paid. */
  toCollect: Record<Currency, number>
  /** Paid, but not delivered. */
  toDeliver: Record<Currency, number>
}

export async function getDashboardTotals(): Promise<DashboardTotals> {
  const supabase = await createClient()
  const [totals, customers] = await Promise.all([
    supabase.rpc("dashboard_totals"),
    supabase.from("customers").select("id", { count: "exact", head: true }),
  ])
  if (totals.error) throw totals.error
  if (customers.error) throw customers.error

  // A currency without items has no row.
  const row = (currency: Currency) => totals.data.find((row) => row.currency === currency)
  const count = (key: "items" | "available" | "requested" | "sold") =>
    totals.data.reduce((sum, row) => sum + row[key], 0)
  const perCurrency = (key: "items" | "collected" | "to_collect" | "to_deliver") => ({
    USD: row("USD")?.[key] ?? 0,
    CRC: row("CRC")?.[key] ?? 0,
  })

  return {
    items: count("items"),
    available: count("available"),
    requested: count("requested"),
    sold: count("sold"),
    customers: customers.count ?? 0,
    itemsByCurrency: perCurrency("items"),
    collected: perCurrency("collected"),
    toCollect: perCurrency("to_collect"),
    toDeliver: perCurrency("to_deliver"),
  }
}

/** Every request and sale that needs follow-up, the longest waiting first. */
export async function getFollowUps(): Promise<SaleRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("customer_items")
    .select("*, customer:customers(id, name), item:items(name, slug, price, currency)")
    .or(NEEDS_FOLLOW_UP)
    .order("requested_at")
  if (error) throw error
  return data.toSorted((a, b) => (waitingSince(a).at < waitingSince(b).at ? -1 : 1))
}

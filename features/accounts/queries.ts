import "server-only"
import { createClient } from "@/lib/supabase/server"

/**
 * Every signed-in account is a seller (ADR-003). Row-level security protects the data on its own;
 * this decides what a page shows.
 */
export async function isSeller(): Promise<boolean> {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  return Boolean(data?.claims)
}

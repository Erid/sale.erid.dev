import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

/** Readiness check for deploys: reads one row, so a broken database or key fails it. */
export async function GET() {
  const error = await readFromDatabase()
  if (error) console.error("Health check failed:", error)
  return Response.json(
    { ok: !error },
    { status: error ? 503 : 200, headers: { "Cache-Control": "no-store" } },
  )
}

async function readFromDatabase(): Promise<unknown> {
  try {
    const supabase = await createClient()
    const { error } = await supabase
      .from("categories")
      .select("id")
      .limit(1)
      .abortSignal(AbortSignal.timeout(5_000))
    return error
  } catch (error) {
    return error
  }
}

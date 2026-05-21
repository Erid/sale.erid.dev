import { type NextRequest, NextResponse } from "next/server"
import Papa from "papaparse"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { csvItemSchema, slugify } from "@/lib/admin/schemas"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const NOINDEX_HEADERS = {
  "X-Robots-Tag": "noindex, nofollow",
  "Cache-Control": "no-store, no-cache",
}

const MAX_ROWS = 500

export interface ImportResult {
  inserted: number
  errors: { row: number; reason: string }[]
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  // Auth check
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  if (!data?.claims) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NOINDEX_HEADERS }
    )
  }

  // Parse multipart form
  let csvText: string
  try {
    const formData = await request.formData()
    const file = formData.get("file")
    if (!file || typeof file === "string") {
      return NextResponse.json(
        { error: "No file provided." },
        { status: 400, headers: NOINDEX_HEADERS }
      )
    }
    csvText = await (file as File).text()
  } catch {
    return NextResponse.json(
      { error: "Failed to read uploaded file." },
      { status: 400, headers: NOINDEX_HEADERS }
    )
  }

  // Parse CSV
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim().toLowerCase(),
  })

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    return NextResponse.json(
      { error: "CSV parse error: " + parsed.errors[0]?.message },
      { status: 400, headers: NOINDEX_HEADERS }
    )
  }

  const rows = parsed.data.slice(0, MAX_ROWS)
  const admin = createAdminClient()
  const result: ImportResult = { inserted: 0, errors: [] }

  for (let i = 0; i < rows.length; i++) {
    const rowNum = i + 2 // 1-indexed + header row
    const raw = rows[i]

    // Validate
    const validated = csvItemSchema.safeParse({
      name: raw["name"],
      slug: raw["slug"] || undefined,
      description: raw["description"] || undefined,
      price: raw["price"],
      currency: raw["currency"] || undefined,
      quantity: raw["quantity"],
      condition: raw["condition"] || undefined,
      availability_status: raw["availability_status"] || undefined,
      payment_status: raw["payment_status"] || undefined,
      fulfillment_status: raw["fulfillment_status"] || undefined,
      location_area: raw["location_area"] || undefined,
      comparison_url: raw["comparison_url"] || undefined,
    })

    if (!validated.success) {
      result.errors.push({
        row: rowNum,
        reason: validated.error.issues[0]?.message ?? "Validation error.",
      })
      continue
    }

    const data = validated.data

    // Generate or sanitize slug
    let slug = data.slug ? slugify(data.slug) : slugify(data.name)
    if (!slug) {
      result.errors.push({
        row: rowNum,
        reason: "Could not generate a valid slug.",
      })
      continue
    }

    // Ensure slug uniqueness by appending -N if taken
    const { count: existing } = await admin
      .from("items")
      .select("id", { count: "exact", head: true })
      .eq("slug", slug)

    if ((existing ?? 0) > 0) {
      // Try appending a suffix up to 99
      let unique = false
      for (let suffix = 2; suffix <= 99; suffix++) {
        const candidate = `${slug}-${suffix}`
        const { count: c } = await admin
          .from("items")
          .select("id", { count: "exact", head: true })
          .eq("slug", candidate)
        if ((c ?? 0) === 0) {
          slug = candidate
          unique = true
          break
        }
      }
      if (!unique) {
        result.errors.push({
          row: rowNum,
          reason: `Slug "${slug}" is taken and no suffix was free.`,
        })
        continue
      }
    }

    // Insert
    const { error: insertError } = await admin.from("items").insert({
      name: data.name,
      slug,
      description: data.description ?? null,
      price: data.price,
      currency: data.currency,
      quantity: data.quantity,
      condition: data.condition,
      availability_status: data.availability_status,
      payment_status: data.payment_status,
      fulfillment_status: data.fulfillment_status,
      location_area: data.location_area ?? null,
      comparison_url: data.comparison_url || null,
    })

    if (insertError) {
      result.errors.push({ row: rowNum, reason: insertError.message })
    } else {
      result.inserted++
    }
  }

  return NextResponse.json(result, { headers: NOINDEX_HEADERS })
}

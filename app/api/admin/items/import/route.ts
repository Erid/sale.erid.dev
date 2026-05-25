import { type NextRequest, NextResponse } from "next/server"
import { Readable } from "stream"
import Papa from "papaparse"
import probe from "probe-image-size"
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

// ---------------------------------------------------------------------------
// Image helpers
// ---------------------------------------------------------------------------

async function fetchImageBuffer(url: string): Promise<Buffer> {
  const res = await fetch(url, { redirect: "follow" })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const ab = await res.arrayBuffer()
  return Buffer.from(ab)
}

async function probeBuffer(
  buffer: Buffer
): Promise<{ width: number; height: number }> {
  const result = await probe(Readable.from(buffer))
  return { width: result.width, height: result.height }
}

function guessContentType(url: string): string {
  const lower = url.toLowerCase().split("?")[0]
  if (lower.endsWith(".png")) return "image/png"
  if (lower.endsWith(".webp")) return "image/webp"
  if (lower.endsWith(".gif")) return "image/gif"
  return "image/jpeg"
}

function guessExtension(url: string, contentType: string): string {
  const lower = url.toLowerCase().split("?")[0]
  if (lower.endsWith(".png")) return "png"
  if (lower.endsWith(".webp")) return "webp"
  if (lower.endsWith(".gif")) return "gif"
  if (contentType === "image/png") return "png"
  if (contentType === "image/webp") return "webp"
  return "jpg"
}

interface ImageUploadError {
  message: string
}

async function uploadItemImage(
  admin: ReturnType<typeof createAdminClient>,
  itemId: string,
  imageUrl: string,
  sortOrder: number
): Promise<ImageUploadError | null> {
  let buffer: Buffer
  try {
    buffer = await fetchImageBuffer(imageUrl)
  } catch (err) {
    return {
      message: `Could not fetch image: ${err instanceof Error ? err.message : String(err)}`,
    }
  }

  let width: number
  let height: number
  try {
    ;({ width, height } = await probeBuffer(buffer))
  } catch {
    return { message: "Could not read image dimensions." }
  }

  const contentType = guessContentType(imageUrl)
  const ext = guessExtension(imageUrl, contentType)
  const storagePath = `${itemId}/${sortOrder}.${ext}`

  const { error: uploadError } = await admin.storage
    .from("item-images")
    .upload(storagePath, buffer, { contentType, upsert: true })

  if (uploadError) {
    return { message: `Storage upload failed: ${uploadError.message}` }
  }

  const { error: dbError } = await admin.from("item_images").insert({
    item_id: itemId,
    storage_path: storagePath,
    sort_order: sortOrder,
    is_primary: sortOrder === 0,
    width,
    height,
  })

  if (dbError) {
    return { message: `Image record insert failed: ${dbError.message}` }
  }

  return null
}

// ---------------------------------------------------------------------------
// POST handler
// ---------------------------------------------------------------------------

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
      description: raw["description"] || undefined,
      price: raw["price"],
      currency: raw["currency"] || undefined,
      quantity: raw["quantity"],
      condition: raw["condition"] || undefined,
      location_area: raw["location_area"] || undefined,
      comparison_url: raw["comparison_url"] || undefined,
      image_url: raw["image_url"] || undefined,
    })

    if (!validated.success) {
      result.errors.push({
        row: rowNum,
        reason: validated.error.issues[0]?.message ?? "Validation error.",
      })
      continue
    }

    const data = validated.data

    // Generate slug from name
    let slug = slugify(data.name)
    if (!slug) {
      result.errors.push({
        row: rowNum,
        reason: "Could not generate a valid slug from the name.",
      })
      continue
    }

    // Ensure slug uniqueness by appending -N if taken
    const { count: existing } = await admin
      .from("items")
      .select("id", { count: "exact", head: true })
      .eq("slug", slug)

    if ((existing ?? 0) > 0) {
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

    // Insert item
    const { data: inserted, error: insertError } = await admin
      .from("items")
      .insert({
        name: data.name,
        slug,
        description: data.description ?? null,
        price: data.price,
        currency: data.currency,
        quantity: data.quantity,
        condition: data.condition,
        location_area: data.location_area ?? null,
        comparison_url: data.comparison_url || null,
      })
      .select("id")
      .single()

    if (insertError || !inserted) {
      result.errors.push({
        row: rowNum,
        reason: insertError?.message ?? "Insert failed.",
      })
      continue
    }

    result.inserted++

    // Upload images if provided (pipe-separated URLs)
    if (data.image_url) {
      const urls = data.image_url
        .split("|")
        .map((u) => u.trim())
        .filter(Boolean)

      for (let imgIdx = 0; imgIdx < urls.length; imgIdx++) {
        const imgErr = await uploadItemImage(
          admin,
          inserted.id,
          urls[imgIdx],
          imgIdx
        )
        if (imgErr) {
          result.errors.push({
            row: rowNum,
            reason: `Image ${imgIdx + 1}: ${imgErr.message}`,
          })
        }
      }
    }
  }

  return NextResponse.json(result, { headers: NOINDEX_HEADERS })
}

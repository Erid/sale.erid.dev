import { type NextRequest, NextResponse } from "next/server"
import { Readable } from "stream"
import { hasLocale } from "next-intl"
import { getTranslations } from "next-intl/server"
import Papa from "papaparse"
import probe from "probe-image-size"
import { routing } from "@/i18n/routing"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { csvItemSchema } from "@/lib/admin/schemas"
import { slugify } from "@/lib/slug"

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

async function probeBuffer(buffer: Buffer): Promise<{ width: number; height: number }> {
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

type ImageError = "imageDownload" | "imageUnreadable" | "imageSave"

async function uploadItemImage(
  admin: ReturnType<typeof createAdminClient>,
  itemId: string,
  imageUrl: string,
  sortOrder: number,
): Promise<ImageError | null> {
  let buffer: Buffer
  try {
    buffer = await fetchImageBuffer(imageUrl)
  } catch {
    return "imageDownload"
  }

  let width: number
  let height: number
  try {
    ;({ width, height } = await probeBuffer(buffer))
  } catch {
    return "imageUnreadable"
  }

  const contentType = guessContentType(imageUrl)
  const ext = guessExtension(imageUrl, contentType)
  const storagePath = `${itemId}/${sortOrder}.${ext}`

  const { error: uploadError } = await admin.storage
    .from("item-images")
    .upload(storagePath, buffer, { contentType, upsert: true })

  if (uploadError) {
    console.error("Imported photo upload failed", uploadError)
    return "imageSave"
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
    console.error("Imported photo record failed", dbError)
    return "imageSave"
  }

  return null
}

// ---------------------------------------------------------------------------
// POST handler
// ---------------------------------------------------------------------------

export async function POST(request: NextRequest): Promise<NextResponse> {
  // API routes have no locale in their path, so the page sends the one in use.
  const requested = request.nextUrl.searchParams.get("locale")
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale
  const t = await getTranslations({ locale, namespace: "admin.itemsImport.errors" })
  const tValidation = await getTranslations({ locale, namespace: "validation" })

  // Auth check
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  if (!data?.claims) {
    return NextResponse.json(
      { error: t("unauthorized") },
      { status: 401, headers: NOINDEX_HEADERS },
    )
  }

  // Parse multipart form
  let csvText: string
  try {
    const formData = await request.formData()
    const file = formData.get("file")
    if (!file || typeof file === "string") {
      return NextResponse.json({ error: t("noFile") }, { status: 400, headers: NOINDEX_HEADERS })
    }
    csvText = await (file as File).text()
  } catch {
    return NextResponse.json(
      { error: t("unreadableFile") },
      { status: 400, headers: NOINDEX_HEADERS },
    )
  }

  // Parse CSV
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim().toLowerCase(),
  })

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    return NextResponse.json({ error: t("invalidCsv") }, { status: 400, headers: NOINDEX_HEADERS })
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
      const problem = validated.error.issues[0]?.message
      result.errors.push({
        row: rowNum,
        reason: problem && tValidation.has(problem) ? tValidation(problem) : t("invalidRow"),
      })
      continue
    }

    const data = validated.data

    // Generate slug from name
    let slug = slugify(data.name)
    if (!slug) {
      result.errors.push({
        row: rowNum,
        reason: t("slugEmpty"),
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
          reason: t("slugTaken", { slug }),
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
      console.error("Imported item insert failed", insertError)
      result.errors.push({
        row: rowNum,
        reason: t("insertFailed"),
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
        const imgErr = await uploadItemImage(admin, inserted.id, urls[imgIdx], imgIdx)
        if (imgErr) {
          result.errors.push({
            row: rowNum,
            reason: t("image", { number: imgIdx + 1, reason: t(imgErr) }),
          })
        }
      }
    }
  }

  return NextResponse.json(result, { headers: NOINDEX_HEADERS })
}

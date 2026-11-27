import { pickLocalized } from "@/lib/i18n/localized"
import { z } from "zod"
import { createAdminClient } from "@/lib/supabase/admin"
import { buildWaMeUrl } from "@/lib/whatsapp/message"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const NOINDEX = {
  "X-Robots-Tag": "noindex, nofollow",
  "Cache-Control": "no-store, no-cache",
}

const Body = z.object({
  listSlug: z.string().min(1).max(100),
  itemIds: z.array(z.string().uuid()).min(1).max(50),
  locale: z.enum(["en", "es"]).default("en"),
})

export interface WhatsAppUnavailableItem {
  id: string
  name?: string
  reason: "sold" | "requested" | "missing"
}

export interface WhatsAppResponse {
  url: string
  unavailable: WhatsAppUnavailableItem[]
}

export async function POST(req: Request): Promise<Response> {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return Response.json(
      { error: "invalid_json" },
      { status: 400, headers: NOINDEX }
    )
  }

  const parsed = Body.safeParse(body)
  if (!parsed.success) {
    return Response.json(
      { error: "invalid_input", issues: parsed.error.issues },
      { status: 400, headers: NOINDEX }
    )
  }

  const { listSlug, itemIds, locale } = parsed.data
  const admin = createAdminClient()

  // Anonymous catalog reads omit the phone. Resolve it only for public lists.
  const { data: list } = await admin
    .from("lists")
    .select("id, slug, name, is_public, whatsapp_phone")
    .eq("slug", listSlug)
    .eq("is_public", true)
    .single()

  if (!list) {
    return Response.json(
      { error: "list_not_found" },
      { status: 404, headers: NOINDEX }
    )
  }

  // Fetch requested items, verifying they belong to this list via inner join
  const { data: items } = await admin
    .from("items")
    .select(
      "id, name, name_en, price, currency, availability_status, list_items!inner(list_id)"
    )
    .in("id", itemIds)
    .eq("list_items.list_id", list.id)

  const found = new Map((items ?? []).map((i) => [i.id, i]))

  const unavailable: WhatsAppUnavailableItem[] = []
  for (const id of itemIds) {
    const it = found.get(id)
    if (!it) {
      unavailable.push({ id, reason: "missing" })
    } else if (it.availability_status === "sold") {
      unavailable.push({ id, name: pickLocalized(it, locale), reason: "sold" })
    } else if (it.availability_status === "requested") {
      unavailable.push({ id, name: pickLocalized(it, locale), reason: "requested" })
    }
  }

  const purchasable = (items ?? []).filter(
    (i) => i.availability_status === "available"
  )

  if (purchasable.length === 0) {
    return Response.json(
      { error: "no_available_items", unavailable },
      { status: 409, headers: NOINDEX }
    )
  }

  const url = buildWaMeUrl({
    phone: (list as typeof list & { whatsapp_phone: string }).whatsapp_phone,
    items: purchasable.map((i) => ({
      name: pickLocalized(i, locale),
      price: i.price,
      currency: i.currency,
    })),
    locale,
  })

  return Response.json({ url, unavailable } satisfies WhatsAppResponse, {
    headers: NOINDEX,
  })
}

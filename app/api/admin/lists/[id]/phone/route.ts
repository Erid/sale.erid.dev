import { type NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const NOINDEX_HEADERS = {
  "X-Robots-Tag": "noindex, nofollow",
  "Cache-Control": "no-store, no-cache",
}

const phoneSchema = z.object({
  phone: z.string().regex(/^\+[0-9]{7,15}$/, "Enter a valid phone number with country code (e.g. +50688887777)."),
})

async function getAuthenticatedUser(_request: NextRequest) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  return data?.claims ?? null
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const claims = await getAuthenticatedUser(request)
  if (!claims) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NOINDEX_HEADERS }
    )
  }

  const { id } = await params
  const admin = createAdminClient()
  const { data, error } = await admin
    .from("lists")
    .select("whatsapp_phone")
    .eq("id", id)
    .single()

  if (error || !data) {
    return NextResponse.json(
      { error: "Not found" },
      { status: 404, headers: NOINDEX_HEADERS }
    )
  }

  return NextResponse.json(
    { phone: data.whatsapp_phone },
    { headers: NOINDEX_HEADERS }
  )
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const claims = await getAuthenticatedUser(request)
  if (!claims) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NOINDEX_HEADERS }
    )
  }

  const body = await request.json()
  const parsed = phoneSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid phone." },
      { status: 400, headers: NOINDEX_HEADERS }
    )
  }

  const { id } = await params
  const admin = createAdminClient()
  const { error } = await admin
    .from("lists")
    .update({ whatsapp_phone: parsed.data.phone })
    .eq("id", id)

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500, headers: NOINDEX_HEADERS }
    )
  }

  return NextResponse.json({ ok: true }, { headers: NOINDEX_HEADERS })
}

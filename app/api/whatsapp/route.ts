import { prepareCheckout } from "@/features/cart/queries"
import { checkoutSchema } from "@/features/cart/schema"

// The answer holds the seller's number, so nothing should store or index it.
const PRIVATE = { "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-store" }

/** Turns the chosen items into a WhatsApp link. POST, so that following links never reaches it. */
export async function POST(request: Request) {
  const input = checkoutSchema.safeParse(await request.json().catch(() => null))
  if (!input.success) {
    return Response.json({ error: "invalid_input" }, { status: 400, headers: PRIVATE })
  }
  return Response.json(await prepareCheckout(input.data), { headers: PRIVATE })
}

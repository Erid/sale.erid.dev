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

  // CloudFront sets this one (sst.config.ts). Visitors can fake the start of X-Forwarded-For.
  const checkout = await prepareCheckout(input.data, request.headers.get("x-visitor-address"))
  if (checkout === "limited") {
    return Response.json({ error: "too_many_requests" }, { status: 429, headers: PRIVATE })
  }
  return Response.json(checkout, { headers: PRIVATE })
}

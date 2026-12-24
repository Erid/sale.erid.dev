import { getCartItems } from "@/features/cart/queries"
import { selectionSchema } from "@/features/cart/schema"

/** What the cart shows for the ids it holds: `?list=<slug>&item=<id>&item=<id>`. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const selection = selectionSchema.safeParse({
    listSlug: params.get("list"),
    itemIds: params.getAll("item"),
  })
  if (!selection.success) return Response.json({ error: "invalid_input" }, { status: 400 })

  return Response.json(await getCartItems(selection.data), {
    headers: { "Cache-Control": "no-store" },
  })
}

import "server-only"
import type { Item, ItemImage } from "@/lib/domain"
import { pickLocalized } from "@/i18n/localized"
import { mainPhoto } from "@/lib/photos"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"
import { buildChatUrl } from "./message"
import type { CheckoutInput, Selection } from "./schema"
import { visitorHash } from "./visitor"

/** An item as the cart shows it. One that was deleted or left the collection has no details. */
export interface CartItem {
  id: string
  details:
    | (Pick<Item, "name" | "name_en" | "price" | "currency" | "availability_status"> & {
        photo: Pick<ItemImage, "storage_path" | "is_primary"> | null
      })
    | null
}

export interface Checkout {
  /** Opens WhatsApp with a message about the available items, or null if there are none. */
  url: string | null
  unavailable: CartItem[]
}

/** The current state of the chosen items, in the order they were chosen. */
export async function getCartItems({ listSlug, itemIds }: Selection): Promise<CartItem[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("items")
    .select(
      "id, name, name_en, price, currency, availability_status, images:item_images(storage_path, is_primary), list_items!inner(lists!inner(slug))",
    )
    .in("id", itemIds)
    .eq("list_items.lists.slug", listSlug)
    .eq("list_items.lists.is_public", true)
    .order("sort_order", { referencedTable: "images" })
  if (error) throw error

  const found = new Map(
    data.map(({ id, images, name, name_en, price, currency, availability_status }) => {
      const photo = mainPhoto(images) ?? null
      const details = { name, name_en, price, currency, availability_status, photo }
      // Check constraints keep currency and status to their types; the generated ones say string.
      return [id, details as CartItem["details"]]
    }),
  )
  return [...new Set(itemIds)].map((id) => ({ id, details: found.get(id) ?? null }))
}

/**
 * Checks the items again and writes the message. Nothing is reserved. Counts the request first, so
 * that every way to reach a seller shares the limit. Without an address, as in local development,
 * there is none.
 */
export async function prepareCheckout(
  { locale, ...selection }: CheckoutInput,
  address: string | null,
): Promise<Checkout | "limited"> {
  if (address && !(await countCheckout(address))) return "limited"

  const items = await getCartItems(selection)
  const available = items.flatMap(({ details }) =>
    details?.availability_status === "available" ? [details] : [],
  )
  const unavailable = items.filter(({ details }) => details?.availability_status !== "available")
  if (available.length === 0) return { url: null, unavailable }

  const url = buildChatUrl({
    phone: await getSellerPhone(selection.listSlug),
    locale,
    items: available.map((item) => ({ ...item, name: pickLocalized(item, locale) })),
  })
  return { url, unavailable }
}

/** Whether the visitor is still within the limit. */
async function countCheckout(address: string): Promise<boolean> {
  const { data, error } = await createAdminClient().rpc("count_checkout", {
    p_visitor: visitorHash(address, process.env.SUPABASE_SERVICE_ROLE_KEY!),
  })
  if (error) throw error
  return data
}

/** Visitors can't read this column, so it takes the client that skips row-level security. */
async function getSellerPhone(listSlug: string): Promise<string> {
  const { data, error } = await createAdminClient()
    .from("lists")
    .select("whatsapp_phone")
    .eq("slug", listSlug)
    .eq("is_public", true)
    .single()
  if (error) throw error
  return data.whatsapp_phone
}

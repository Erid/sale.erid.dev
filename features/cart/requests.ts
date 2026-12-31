import type { Channel } from "./channels"
import type { CartItem, Checkout } from "./queries"
import type { CheckoutInput, Selection } from "./schema"

// The cart calls API routes rather than server actions, because a buyer can leave a page open for
// days. A route keeps its address when a new version is deployed; a server action may not.

/** The current state of the items, or null if the server didn't answer. */
export async function loadCartItems({ listSlug, itemIds }: Selection): Promise<CartItem[] | null> {
  const params = new URLSearchParams({ list: listSlug })
  for (const id of itemIds) params.append("item", id)
  return answerFrom(fetch(`/api/cart?${params}`))
}

/**
 * The link to the chat and what had to be left out, "limited" if this visitor has checked out too
 * often, or null if the server didn't answer.
 */
export async function requestCheckout(
  channel: Channel,
  input: CheckoutInput,
): Promise<Checkout | "limited" | null> {
  return answerFrom<Checkout | "limited">(
    fetch(`/api/${channel}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }),
    (response) => (response.status === 429 ? "limited" : null),
  )
}

/** Opens the chat in a new tab. Browsers may block one after a wait, so then it uses this tab. */
export function openChat(url: string) {
  const tab = window.open(url, "_blank")
  if (tab) tab.opener = null
  else window.location.assign(url)
}

async function answerFrom<T>(
  request: Promise<Response>,
  whenRefused: (response: Response) => T | null = () => null,
): Promise<T | null> {
  try {
    const response = await request
    if (response.ok) return await response.json()
    console.error("The cart request was refused", response.status)
    return whenRefused(response)
  } catch (error) {
    console.error("The server could not be reached", error)
  }
  return null
}

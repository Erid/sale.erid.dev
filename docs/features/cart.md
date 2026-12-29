# Cart and checkout

**Status:** live

Buyers collect items from one collection and send the seller a WhatsApp message about them, without an account. The message is only a request: the seller agrees in the chat and records the sale ([Sales](sales.md)).

## Behaviour

**Cart**

- **CART-1** A buyer adds an item from its page and removes it there or in the cart. Only an available item can be added; any item can be removed.
- **CART-2** The cart survives a reload, and every open tab of the same browser shares it.
- **CART-3** A cart holds items from one collection, because each collection has its own WhatsApp number. Adding an item from another one asks before replacing the cart. An item in several collections fits a cart from any of them.
- **CART-4** Opening the cart reads current names, prices and availability. Names follow the page's language.
- **CART-5** Items that are requested, sold or gone stay listed and are marked. They don't count in the total.
- **CART-6** Totals keep each currency apart.

**Checkout**

- **CART-7** Sending opens WhatsApp with a draft to the collection's number. It lists the available items in the order they were added, with prices and, for more than one item, a total per currency. The buyer still has to press send there.
- **CART-8** The server checks availability again. If some items can't be requested any more, the buyer sees which ones and chooses to remove them and continue, or to go back.
- **CART-9** If no item is available, the buyer is told and WhatsApp doesn't open.
- **CART-10** "Ask about this item on WhatsApp" on an item's page sends the same draft for that item alone and leaves the cart as it is.
- **CART-11** If the browser blocks the new tab, the chat opens in the current one.
- **CART-12** The cart keeps its items after the chat opens, because the buyer may not have sent the message.
- **CART-13** One visitor can check out 20 times in each hour of the clock, from the cart and item pages together. After that the server refuses, without giving out the number, and the buyer is asked to try again in an hour. The cart stays as it was. A visitor is one internet address; for IPv6, one connection's range of addresses.

## Rules and limits

- **Access:** anyone can check out. Nothing is reserved. To count checkouts, the server stores a keyed hash of the buyer's address, never the address, and a checkout deletes those from earlier hours.
- **WhatsApp number:** it never appears in a page. The server gives it out only inside the chat link, for an available item in a public collection. That answer must not be stored or indexed.
- **Limits:** a cart holds up to 50 items. The limit on checkouts (CART-13) counts valid requests only. It slows down someone who collects sellers' numbers, but doesn't prevent it: each allowed checkout still gives one out. It is generous because phone networks put many buyers behind one address. Locally there is no limit, because CloudFront provides the address.
- **Failures:** if the cart can't load, the buyer can try again or send anyway. If checkout fails, they are told, and the cart stays as it was.

## Where it lives

| Part               | Location                                                                                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Routes             | [`/api/cart`](../../app/api/cart/route.ts), [`/api/whatsapp`](../../app/api/whatsapp/route.ts)                                                                                       |
| Cart               | [cart-button.tsx](../../features/cart/cart-button.tsx), [cart-contents.tsx](../../features/cart/cart-contents.tsx), [store.ts](../../features/cart/store.ts)                         |
| Item page          | [add-to-cart-button.tsx](../../features/cart/add-to-cart-button.tsx), [ask-button.tsx](../../features/cart/ask-button.tsx)                                                           |
| Server             | [queries.ts](../../features/cart/queries.ts), [message.ts](../../features/cart/message.ts), [visitor.ts](../../features/cart/visitor.ts), [schema.ts](../../features/cart/schema.ts) |
| Table and function | `checkout_counts` and `count_checkout`, in [17_checkout_limit.sql](../../supabase/schemas/17_checkout_limit.sql)                                                                     |
| Browser storage    | `sell-erid-cart-v1`, which holds only item ids and the collection's slug                                                                                                             |

## Tests

| Rule    | Tests                                                                                                                                                                                  |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CART-1  | [cart.spec.ts](../../tests/e2e/cart.spec.ts)                                                                                                                                           |
| CART-2  | [cart.spec.ts](../../tests/e2e/cart.spec.ts)                                                                                                                                           |
| CART-3  | [cart.spec.ts](../../tests/e2e/cart.spec.ts), [store.test.ts](../../features/cart/store.test.ts), [add-to-cart-button.stories.tsx](../../features/cart/add-to-cart-button.stories.tsx) |
| CART-4  | [cart.spec.ts](../../tests/e2e/cart.spec.ts)                                                                                                                                           |
| CART-5  | [cart.spec.ts](../../tests/e2e/cart.spec.ts), [cart-contents.stories.tsx](../../features/cart/cart-contents.stories.tsx)                                                               |
| CART-6  | [cart.spec.ts](../../tests/e2e/cart.spec.ts), [message.test.ts](../../features/cart/message.test.ts), [cart-contents.stories.tsx](../../features/cart/cart-contents.stories.tsx)       |
| CART-7  | [cart.spec.ts](../../tests/e2e/cart.spec.ts), [message.test.ts](../../features/cart/message.test.ts)                                                                                   |
| CART-8  | [cart.spec.ts](../../tests/e2e/cart.spec.ts), [cart-contents.stories.tsx](../../features/cart/cart-contents.stories.tsx)                                                               |
| CART-9  | [journey.spec.ts](../../tests/e2e/journey.spec.ts)                                                                                                                                     |
| CART-10 | [cart.spec.ts](../../tests/e2e/cart.spec.ts)                                                                                                                                           |
| CART-11 | [cart.spec.ts](../../tests/e2e/cart.spec.ts)                                                                                                                                           |
| CART-12 | [journey.spec.ts](../../tests/e2e/journey.spec.ts)                                                                                                                                     |
| CART-13 | [cart.spec.ts](../../tests/e2e/cart.spec.ts), [visitor.test.ts](../../features/cart/visitor.test.ts), [cart-contents.stories.tsx](../../features/cart/cart-contents.stories.tsx)       |

Also tested: the seller's number stays hidden, invalid requests are refused ([cart.spec.ts](../../tests/e2e/cart.spec.ts)), and a cart holds at most 50 items ([store.test.ts](../../features/cart/store.test.ts)).

Not covered:

- CART-10: the cart stays as it is after asking about one item.
- CART-13: that CloudFront passes on the visitor's real address. Only a check in production can show it.

## Known gaps

- The draft has no link to the item or to the buyer's selection ([plan](../CHAT-REQUESTS.md)).

## History

| Date       | Change                                                                            | Reference |
| ---------- | --------------------------------------------------------------------------------- | --------- |
| 2026-12-28 | A visitor can check out 20 times an hour; before, there was no limit              | #5        |
| 2026-12-24 | Messages appear below the header; before, they covered the cart button on a phone | #26       |
| 2026-12-24 | The cart shows English names on English pages                                     |           |
| 2026-12-24 | A cart whose items are all gone lists them; before, it loaded forever             |           |
| 2026-12-24 | Two open tabs no longer overwrite each other's cart                               |           |
| 2026-12-24 | An item in several collections fits a cart from any of them                       |           |
| 2026-12-24 | The chat opens even when the browser blocks new tabs                              |           |
| 2026-12-24 | A failed request says so; before, it said items were unavailable                  |           |
| 2026-12-24 | Requested items can no longer be added, since checkout refuses them               |           |

# From a buyer’s question to a seller’s reservation

## Links in the WhatsApp message

The generated `wa.me` URL opens a draft on the buyer’s device. The seller receives the draft text once the buyer sends it.

| Buyer action | What the seller receives today | Missing feature |
| --- | --- | --- |
| Ask about an item | The item name and price in the standard availability message. | Include the public item URL in the buyer’s locale. |
| Contact the seller from the cart | Available item names and prices, plus per-currency totals for multiple items. The cart stays in the buyer’s browser. | Save the selection at checkout and include a link that lets the signed-in seller review that snapshot on their own device. |

Both buttons currently send the same request shape. A one-item cart and an inquiry about that item can produce identical requests. To generate the intended links, checkout must distinguish which button the buyer used.

## What happens today

| Step | Buyer experience | Application behavior |
| --- | --- | --- |
| Browse | Open a public item or collection. Add items from one collection to the cart. | The cart drawer reads item IDs and the collection slug from browser storage. Public catalog reads omit the collection’s WhatsApp number. |
| Ask or check out | Click the item’s WhatsApp button or the cart’s checkout button. | Both call `POST /api/whatsapp` with the collection slug, 1–50 item IDs and the locale. The item button sends one ID. |
| Check availability | Continue with available items. For a mixed cart, review the exceptions and choose whether to continue. | The server checks that the collection is public and the items belong to it. Sold, requested and missing items are excluded. A private or unknown collection gets 404. An entirely unavailable selection gets 409. Neither response includes a chat URL. |
| Open chat | Review, edit and send the draft in WhatsApp. | The successful response contains the destination and a localized draft with names, prices and, for multiple available items, totals per currency. Today the draft contains neither an item link nor a cart link. Opening it creates no customer, reservation or sale. |
| Confirm | The seller agrees on items and exceptions in chat. | The seller selects or creates the customer and records each accepted item in the admin UI. An open customer-item record makes the item requested. Cancellation releases it and retains the history. |

Implementation references are the [item button](../components/catalog/item-actions.tsx), [cart drawer](../components/cart/cart-drawer.tsx), [checkout handler](../app/api/whatsapp/route.ts), [message builder](../lib/whatsapp/message.ts) and [seller actions](../lib/admin/requests.ts).

### Who can see the destination?

A crawler following links on the public catalog has no seller chat URL to follow. The database also denies direct anonymous reads of the phone column. Authenticated sellers can read it. The buyer’s browser receives the digits in the path of the returned `wa.me` URL and passes that URL to WhatsApp when opening the draft. Anyone able to make the same valid guest request can retrieve the number. There is no rate limit on this route.

The route sets `Cache-Control: no-store, no-cache` and `X-Robots-Tag: noindex, nofollow`. The site’s robots rules disallow `/api/`. These discourage storage and indexing by cooperative clients. Keep destinations out of catalog HTML, metadata, sitemaps, client bundles, analytics and request logs. This boundary applies to the running catalog. A phone committed in Git history is separately discoverable if that history is published. See [list grants](../supabase/schemas/07_lists.sql), [robots rules](../app/robots.ts) and the [public release guide](PUBLIC-RELEASE.md).

## Product work to plan

1. **Single-item inquiry.** The button now reads “Ask about this item on WhatsApp” / “Consultar por WhatsApp sobre este artículo”. Next, give the draft a singular question and the absolute locale-prefixed item URL. Keep “Add to Cart” separate. Opening or abandoning the conversation leaves inventory available.
2. **Cart review link.** Include a link to the selection as it stood when the buyer opened chat. The seller opens it on their own device, signs in if needed, and sees the selected items, original prices and current availability. A proposed design stores a snapshot under an opaque reference. Keep customer details, phone numbers and notes out of the URL and link previews. Require seller authentication to read the snapshot or confirm any item, even if someone forwards the link. Opening a link, including by a chat preview crawler, must have no sale side effects. Decide snapshot retention, expiry behavior and how to present changed prices before building it.
3. **Seller confirmation.** From that review, choose or create the customer, accept a subset and recheck availability on save. Reopening or retrying a confirmation must preserve prior decisions without duplicate requests. Report conflicts per item and give the seller a short reply to copy into the conversation listing confirmed items and exceptions. The app remains the record of which customer reserved each item.
4. **Telegram alongside WhatsApp.** Let the seller configure either or both destinations per collection. Keep existing WhatsApp collections working. Show only configured channel choices and resolve the selected destination after the buyer acts. Telegram supports `https://t.me/<username>?text=<encoded draft>`. Use a validated seller username with the same item or cart link and privacy boundary. The current list schema requires a WhatsApp phone, and creating a customer requires a phone. Decide how to identify a Telegram-only customer without inventing a phone number. [Telegram username links](https://core.telegram.org/api/links#public-username-links)
5. **Payment and delivery follow-up.** Today “mark sold” records fully paid and delivered together. On an open request the seller can record either event first. Recording the second completes the sale. The dashboard’s specific follow-up buckets currently filter for sold rows, so ordinary open, delivered/unpaid or paid/awaiting-pickup rows land in the general requested bucket. Route them to the outstanding task. Partial payments need an amount received, agreed price, currency and remaining balance per sale. Decide how to record installments and corrections. A delivered item with a balance must stay in collections until paid. [Follow-up query](../lib/admin/queries.ts) · [Sale schema](../supabase/schemas/10_customers_and_customer_items.sql)
6. **Aging inventory.** Add a seller view for available items ordered by time publicly listed, with separate indicators for zero views and zero confirmed requests. An item’s creation time can precede publication. Define first publication vs republication, the age threshold, what qualifies as a view, and how to handle periods before measurement began. Use aggregate counts without storing buyer contact details. Distinguish a chat opened from a request recorded by the seller.

## E2E coverage to add

The [existing Playwright suite](../tests/catalog.spec.ts) checks closed email signup, denied guest access to customers and list phones, denied guest item saves, and a seller publish/edit flow. It checks the English checkout response and an item selling after the drawer opened. Use fictional contacts and intercept external chat navigation so tests never message a seller.

| Priority | Missing scenario | Observable outcome |
| --- | --- | --- |
| Now | Browse list and item in both locales before clicking | No checkout request, seller number or chat URL in public HTML, hydration data, metadata or sitemap. GET on the checkout endpoint yields no destination. |
| Now | Open the item or mixed-currency cart chat | Correct seller, localized items and separate totals. Successful POST has no-store/noindex headers. Inventory and customer records stay unchanged. |
| Now | Mixed stale cart, wrong collection, private list, invalid input, network failure | Review excludes unavailable items, cancel preserves the cart, continue removes only excluded items. Invalid or entirely ineligible selections yield no destination. Buyer can retry a failed request. |
| Now | Reload the cart, add a duplicate, then pick an item from another list | Selection survives reload. A duplicate is counted once. Items from different sellers never enter the same outgoing draft. |
| Now | Anonymous Auth sign-in and unauthenticated seller routes | Anonymous sign-in rejected, guest admin writes denied, internally provisioned seller can sign in. |
| Now | Reserve, cancel and reserve again for another customer | Availability and customer history agree. Competing reservations produce a single active request. |
| Now / follow-up fix | Pay first, deliver first, settle both together, refund | Each outstanding task appears in the appropriate queue. Completion clears it. Eligible refund returns the item to inventory. |
| With review links | Open item and cart links on another device, signed out, then as seller | Item inquiry opens the correct localized item. Cart review survives login and changes to browser storage. Preview fetches disclose no customer data. Expired references have a clear outcome. |
| With confirmation | Subset accepted, price changed, concurrent reservation, repeated confirmation | Only accepted available items attach to the chosen customer. Seller can relay the actual result. Retries create no duplicates. |
| With Telegram | WhatsApp only, Telegram only, both, and a disabled channel | Buttons match configuration. Correct recipient gets the encoded draft. Unconfigured channels disclose no destination. Telegram-only customer can be recorded. |
| With partial payments | Deposit, delivery with balance, final installment | Correct outstanding amount in the original currency, no premature completion, no duplicate installment on retry. |
| With aging inventory | Old public listings with zero views, views only, or prior requests, plus private and newly published items | Seller can distinguish low visibility from low demand. Private items and unknown historical counts do not appear as measured zeroes. |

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

- **CART-7** Sending opens WhatsApp with a draft to the collection's number. It names the collection and lists the available items in the order they were added, with prices and, for more than one item, a total per currency. The buyer still has to press send there.
- **CART-8** The server checks availability again. If some items can't be requested any more, the buyer sees which ones and chooses to remove them and continue, or to go back.
- **CART-9** If no item is available, the buyer is told and WhatsApp doesn't open.
- **CART-10** "Ask on WhatsApp" on an item's page sends the same draft for that item alone and leaves the cart as it is.
- **CART-11** If the browser blocks the new tab, the chat opens in the current one.
- **CART-12** The cart keeps its items after the chat opens, because the buyer may not have sent the message.
- **CART-13** One visitor can check out 20 times in each hour of the clock, from the cart and item pages together. After that the server refuses, without giving out the number, and the buyer is asked to try again in an hour. The cart stays as it was. A visitor is one internet address; for IPv6, one connection's range of addresses.
- **CART-14** Clearing the cart asks for confirmation first.
- **CART-15** The cart shows the draft before the buyer opens the chat, word for word.

## Rules and limits

- **Access:** anyone can check out. Nothing is reserved. To count checkouts, the server stores a keyed hash of the buyer's address, never the address, and a checkout deletes those from earlier hours. The buyer's browser keeps only the ids of the items and the collection's address.
- **WhatsApp number:** it never appears in a page. The server gives it out only inside the chat link, for an available item in a public collection. That answer must not be stored or indexed.
- **Limits:** a cart holds up to 50 items. The limit on checkouts (CART-13) counts valid requests only. It slows down someone who collects sellers' numbers, but doesn't prevent it: each allowed checkout still gives one out. It is generous because phone networks put many buyers behind one address. Locally there is no limit, because CloudFront provides the address.
- **Failures:** if the cart can't load, the buyer can try again or send anyway. If checkout fails, they are told, and the cart stays as it was.

## Not covered

- CART-9: WhatsApp doesn't open.
- CART-10: that the cart stays as it is.
- CART-13: that CloudFront passes on the visitor's real address. Only a check in production can show it.
- The WhatsApp number: tests search each page for it in one language only, and none proves that browsing alone never asks for it.

## Known gaps

- The buttons can offer Telegram as well, but only WhatsApp is on until a collection can choose ([#14](https://github.com/Erid/sale.erid.dev/issues/14)).
- A question about one item has no link to it ([#17](https://github.com/Erid/sale.erid.dev/issues/17)).
- The cart's draft has no link to the buyer's selection ([#18](https://github.com/Erid/sale.erid.dev/issues/18)).

## History

| Date       | Change                                                                            | Reference                                              |
| ---------- | --------------------------------------------------------------------------------- | ------------------------------------------------------ |
| 2026-12-31 | The cart previews the draft, which names the collection                           | [#16](https://github.com/Erid/sale.erid.dev/issues/16) |
| 2026-12-31 | Clearing the cart asks first                                                      | [#16](https://github.com/Erid/sale.erid.dev/issues/16) |
| 2026-12-28 | A visitor can check out 20 times an hour; before, there was no limit              | [#5](https://github.com/Erid/sale.erid.dev/issues/5)   |
| 2026-12-24 | Messages appear below the header; before, they covered the cart button on a phone | [#26](https://github.com/Erid/sale.erid.dev/issues/26) |
| 2026-12-24 | The cart shows English names on English pages                                     |                                                        |
| 2026-12-24 | A cart whose items are all gone lists them; before, it loaded forever             |                                                        |
| 2026-12-24 | Two open tabs no longer overwrite each other's cart                               |                                                        |
| 2026-12-24 | An item in several collections fits a cart from any of them                       |                                                        |
| 2026-12-24 | The chat opens even when the browser blocks new tabs                              |                                                        |
| 2026-12-24 | A failed request says so; before, it said items were unavailable                  |                                                        |
| 2026-12-24 | Requested items can no longer be added, since checkout refuses them               |                                                        |

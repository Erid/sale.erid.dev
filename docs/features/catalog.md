# Catalog

**Status:** live

What buyers see: the home page with public collections, a collection with its search and filters, and the page of one item. The buttons there that request an item belong to [Cart and checkout](cart.md); the seller's panel and request history belong to [Sales](sales.md).

## Behaviour

**Home page**

- **CATALOG-1** The home page shows every public collection, newest first, with its name, description, how many items a buyer can see in it and when it or one of them last changed.
- **CATALOG-2** A collection's cover uses up to three photos, from its first items that have one.

**Collection**

- **CATALOG-3** Items appear in the seller's order (COLLECTIONS-4), whether or not they have a photo.
- **CATALOG-4** A card shows the item's main photo, name, price, condition and category, and whether it is available, requested or sold. Without a photo it shows part of the description.
- **CATALOG-5** Search looks in names and descriptions, in both languages. Every word typed must be the start of a word in the item. Accents and capitals don't matter. The best matches come first.
- **CATALOG-6** Buyers can filter by one category, availability, one condition, several tags and a price range. The categories offered are those of the items in the collection. An item has to match every filter, and have every chosen tag.
- **CATALOG-7** A price range covers both currencies. Prices in colones are compared with it at a [reference rate](../deploy.md#exchange-rate), which the filter shows. Buyers can split it into a range for each currency, and then a currency without a range stays visible. An item's own price is never converted.
- **CATALOG-8** The address holds the filters, so a filtered collection can be shared or bookmarked. A value that makes no sense turns off that filter only.
- **CATALOG-9** Every filter in use can be removed on its own, or all of them together with the search. The collection says how many of its items match.

**Item**

- **CATALOG-10** The item page shows its photos, name, price, status, description, condition, category, tags, area and, above one, quantity. In English, a missing translation falls back to the Spanish text.
- **CATALOG-11** Buyers can enlarge the photos and move through them with the buttons, the arrow keys or a swipe. The button that enlarges a photo is always visible. Escape closes the enlarged photo.
- **CATALOG-12** When the seller gave a link to the same thing new, the page links to that shop. With a higher price for the new one, it shows both prices and the saving.
- **CATALOG-13** Up to six related items follow: unsold, public, and sharing the category or a tag. The most alike come first.
- **CATALOG-14** An item in no public collection can't be requested. Only a signed-in seller can open its page, which says so.
- **CATALOG-16** After browsing a collection, the item page leads back to it with its filters and says how many there are. Straight after opening the item, it also returns to the same place on the page.
- **CATALOG-17** After opening a shared link, the item page links to every public collection the item is in.
- **CATALOG-18** The area is a neighbourhood, never an address. It opens on a map, and the page says it is approximate.

**Search engines**

- **CATALOG-15** The sitemap lists the home page, every public collection and the items in them, in both languages. Private ones never appear, whoever asks.

## Rules and limits

- **Access:** row-level security lets visitors read public collections and the items in them. A signed-in seller can read everything, so `search_items` also checks that a collection is public. Visitors can't list photo files, but [anyone with a photo's address can open it](../architecture.md#adr-004-photos-are-public).
- **Sold items:** a collection can hide them (COLLECTIONS-6). Their own page still opens from a link.
- **Limits:** the database returns at most 1,000 items for a collection. Category and tag filters apply to those.
- **Failures:** an unknown or private address shows "not found". If the database can't answer, the page shows an error with a retry. If only the related items fail, the item still opens without them.

## Not covered

- CATALOG-1: the order of the collections, their descriptions and when they last changed.
- CATALOG-5: searching descriptions, and the best matches first.
- CATALOG-6: filtering by condition, and that only the collection's own categories are offered.
- CATALOG-10: the quantity.
- CATALOG-13: at most six related items, without sold ones, the most alike first.
- CATALOG-14: a visitor who opens the page of an item outside public collections.

## Known gaps

- On a screen wider than a phone, a collection's cards appear only once the page's JavaScript has run, because the column layout needs the screen width ([#22](https://github.com/Erid/sale.erid.dev/issues/22)).
- The reference rate for the price filter is set by hand ([#42](https://github.com/Erid/sale.erid.dev/issues/42)).

## History

| Date       | Change                                                                                                | Reference                                              |
| ---------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| 2026-12-31 | The home page opens with the collections instead of a banner, and says when each last changed         | [#16](https://github.com/Erid/sale.erid.dev/issues/16) |
| 2026-12-31 | The item page leads back to the collection, and shows the area on a map                               | [#16](https://github.com/Erid/sale.erid.dev/issues/16) |
| 2026-12-31 | On a phone, the price and the buttons to request an item stay at the bottom of its page               | [#16](https://github.com/Erid/sale.erid.dev/issues/16) |
| 2026-12-31 | One price range covers both currencies, and can be split; before, there was always one for each       | [#16](https://github.com/Erid/sale.erid.dev/issues/16) |
| 2026-12-31 | Cards always show the condition and category; before, the condition appeared only under a mouse       | [#16](https://github.com/Erid/sale.erid.dev/issues/16) |
| 2026-12-24 | Visitors can no longer list the photo files, which included those of private items                    | [#1](https://github.com/Erid/sale.erid.dev/issues/1)   |
| 2026-12-24 | The names of requested and sold items are no longer faded, and screen readers name the Filters button |                                                        |
| 2026-12-24 | Cards show the name and price; before, cards with a photo cut them off                                |                                                        |
| 2026-12-24 | Items follow the seller's order; before, the newest came first and those without a photo last         |                                                        |
| 2026-12-24 | Search finds the start of a word and ignores accents                                                  |                                                        |
| 2026-12-24 | The filter panel opens on desktop too, and includes availability                                      |                                                        |
| 2026-12-24 | One invalid filter in the address no longer turns off the others                                      |                                                        |
| 2026-12-24 | Private items no longer appear among related items or in the sitemap for a signed-in seller           |                                                        |
| 2026-12-24 | The link to a shop no longer loads its icon from Google                                               |                                                        |

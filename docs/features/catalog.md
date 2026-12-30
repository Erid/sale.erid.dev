# Catalog

**Status:** live

What buyers see: the home page with public collections, a collection with its search and filters, and the page of one item.

## Behaviour

**Home page**

- **CATALOG-1** The home page shows every public collection, newest first, with its name, description and how many items a buyer can see in it.
- **CATALOG-2** A collection's cover uses up to three photos, from its first items that have one.

**Collection**

- **CATALOG-3** Items appear in the seller's order (COLLECTIONS-4), whether or not they have a photo.
- **CATALOG-4** A card shows the item's main photo, name and price, and says when the item is requested or sold.
- **CATALOG-5** Search looks in names and descriptions, in both languages. Every word typed must be the start of a word in the item. Accents and capitals don't matter. The best matches come first.
- **CATALOG-6** Buyers can filter by one category, availability, one condition, several tags and a price range in each currency. An item has to match every filter, and have every chosen tag.
- **CATALOG-7** A price range applies to its own currency only. Items priced in the other currency stay visible.
- **CATALOG-8** The address holds the filters, so a filtered collection can be shared or bookmarked. A value that makes no sense turns off that filter only.
- **CATALOG-9** Every filter in use can be removed on its own, or all of them together.

**Item**

- **CATALOG-10** The item page shows its photos, name, price, description, condition, category, tags, area and, above one, quantity. In English, a missing translation falls back to the Spanish text.
- **CATALOG-11** Buyers can enlarge the photos and move through them with the buttons, the arrow keys or a swipe. Escape closes the enlarged photo.
- **CATALOG-12** When the seller gave a link to the same thing new, the page links to that shop. With a price as well, it shows both prices and the saving.
- **CATALOG-13** Up to six related items follow: unsold, public, and sharing the category or a tag. The most alike come first.
- **CATALOG-14** An item in no public collection can't be requested. Only a signed-in seller can open its page, which says so.

**Search engines**

- **CATALOG-15** The sitemap lists the home page, every public collection and the items in them, in both languages. Private ones never appear, whoever asks.

## Rules and limits

- **Access:** row-level security lets visitors read public collections and the items in them. A signed-in seller can read everything, so `search_items` also checks that a collection is public. Visitors can't list photo files, but [anyone with a photo's address can open it](../architecture.md#adr-004-photos-are-public).
- **Sold items:** a collection can hide them (COLLECTIONS-6). Their own page still opens from a link.
- **Limits:** the database returns at most 1,000 items for a collection. Category and tag filters apply to those.
- **Failures:** an unknown or private address shows "not found". If the database can't answer, the page shows an error with a retry. If only the related items fail, the item still opens without them.

## Where it lives

| Part          | Location                                                                                                                                                                    |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Routes        | `/`, `/l/[listSlug]`, `/i/[itemSlug]`, `/sitemap.xml`                                                                                                                       |
| Screens       | [home.tsx](../../features/catalog/home.tsx), [collection-page.tsx](../../features/catalog/collection-page.tsx), [item-details.tsx](../../features/catalog/item-details.tsx) |
| Filters       | [filters.ts](../../features/catalog/filters.ts), [filter-bar.tsx](../../features/catalog/filter-bar.tsx), [filter-panel.tsx](../../features/catalog/filter-panel.tsx)       |
| Photos        | [item-gallery.tsx](../../features/catalog/item-gallery.tsx), [photo-viewer.tsx](../../features/catalog/photo-viewer.tsx)                                                    |
| Reads         | [queries.ts](../../features/catalog/queries.ts)                                                                                                                             |
| Search        | [search_items](../../supabase/schemas/functions/search_items.sql)                                                                                                           |
| Public access | [items](../../supabase/schemas/policies/item_public_read.sql), [lists](../../supabase/schemas/tables/lists.sql), [list_items](../../supabase/schemas/tables/list_items.sql) |

The buttons that request an item belong to [Cart and checkout](cart.md). The seller's panel and request history on the item page belong to [Sales](sales.md).

## Tests

| Rule       | Tests                                                                                                                                                                                                            |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CATALOG-1  | [catalog.spec.ts](../../tests/e2e/catalog.spec.ts)                                                                                                                                                               |
| CATALOG-2  | [catalog.spec.ts](../../tests/e2e/catalog.spec.ts)                                                                                                                                                               |
| CATALOG-3  | [catalog.spec.ts](../../tests/e2e/catalog.spec.ts)                                                                                                                                                               |
| CATALOG-4  | [catalog.spec.ts](../../tests/e2e/catalog.spec.ts), [item-card.stories.tsx](../../features/catalog/item-card.stories.tsx)                                                                                        |
| CATALOG-5  | [catalog-filters.spec.ts](../../tests/e2e/catalog-filters.spec.ts)                                                                                                                                               |
| CATALOG-6  | [catalog-filters.spec.ts](../../tests/e2e/catalog-filters.spec.ts), [collection-page.stories.tsx](../../features/catalog/collection-page.stories.tsx)                                                            |
| CATALOG-7  | [catalog-filters.spec.ts](../../tests/e2e/catalog-filters.spec.ts)                                                                                                                                               |
| CATALOG-8  | [catalog-filters.spec.ts](../../tests/e2e/catalog-filters.spec.ts), [filters.test.ts](../../features/catalog/filters.test.ts), [collection-page.stories.tsx](../../features/catalog/collection-page.stories.tsx) |
| CATALOG-9  | [catalog-filters.spec.ts](../../tests/e2e/catalog-filters.spec.ts)                                                                                                                                               |
| CATALOG-10 | [journey.spec.ts](../../tests/e2e/journey.spec.ts), [localized.test.ts](../../i18n/localized.test.ts), [item-details.stories.tsx](../../features/catalog/item-details.stories.tsx)                               |
| CATALOG-11 | [item-page.spec.ts](../../tests/e2e/item-page.spec.ts)                                                                                                                                                           |
| CATALOG-12 | [item-details.stories.tsx](../../features/catalog/item-details.stories.tsx)                                                                                                                                      |
| CATALOG-13 | [catalog.spec.ts](../../tests/e2e/catalog.spec.ts), [item-page.spec.ts](../../tests/e2e/item-page.spec.ts)                                                                                                       |
| CATALOG-14 | [item-page.spec.ts](../../tests/e2e/item-page.spec.ts), [item-details.stories.tsx](../../features/catalog/item-details.stories.tsx)                                                                              |
| CATALOG-15 | [catalog.spec.ts](../../tests/e2e/catalog.spec.ts)                                                                                                                                                               |

Not covered:

- CATALOG-1: the order of the collections, and their descriptions.
- CATALOG-5: searching descriptions, and the best matches first.
- CATALOG-6: filtering by condition.
- CATALOG-10: the area and the quantity.
- CATALOG-13: at most six related items, without sold ones, the most alike first.
- CATALOG-14: a visitor who opens the page of an item outside public collections.

## Known gaps

- A collection's cards appear only once the page's JavaScript has run, because the column layout needs the screen width.

## History

| Date       | Change                                                                                                | Reference |
| ---------- | ----------------------------------------------------------------------------------------------------- | --------- |
| 2026-12-24 | Visitors can no longer list the photo files, which included those of private items                    | #1        |
| 2026-12-24 | The names of requested and sold items are no longer faded, and screen readers name the Filters button |           |
| 2026-12-24 | Cards show the name and price; before, cards with a photo cut them off                                |           |
| 2026-12-24 | Items follow the seller's order; before, the newest came first and those without a photo last         |           |
| 2026-12-24 | Search finds the start of a word and ignores accents                                                  |           |
| 2026-12-24 | The filter panel opens on desktop too, and includes availability                                      |           |
| 2026-12-24 | One invalid filter in the address no longer turns off the others                                      |           |
| 2026-12-24 | Private items no longer appear among related items or in the sitemap for a signed-in seller           |           |
| 2026-12-24 | The link to a shop no longer loads its icon from Google                                               |           |

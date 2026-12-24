# Collections

**Status:** live

Sellers group items into collections and share each one as a link. Buyers see public collections on the home page. The code and database call them `lists`.

## Behaviour

- **COLLECTIONS-1** A seller creates a collection with a name, an address (slug), an optional description, a WhatsApp number and any number of items.
- **COLLECTIONS-2** While creating, the address follows the name. When editing, it changes only if the seller changes it.
- **COLLECTIONS-3** A new collection is private. Buyers can open a collection, and see it on the home page, only while it is public.
- **COLLECTIONS-4** Items keep the order the seller drags them into, and buyers see them in that order.
- **COLLECTIONS-5** Saving stores the details, the number, the items and their order together. If any part fails, nothing changes.
- **COLLECTIONS-6** When "Show sold items" is off, buyers don't see sold items in the collection, its item count or its cover photos.
- **COLLECTIONS-7** An address already in use is reported next to the field, and nothing is saved.
- **COLLECTIONS-8** Deleting a collection leaves its items in the inventory.
- **COLLECTIONS-9** The seller can copy a public collection's link from the table. A shared link shows the site's preview image.

## Rules and limits

- **Access:** any signed-in seller can manage every collection. Row-level security enforces it, and anonymous visitors can't call `save_list`.
- **WhatsApp number:** anonymous visitors can't read it from the database. Checkout looks it up on the server and returns it in the WhatsApp link.
- **Limits:** the number needs a country code and 7 to 15 digits. The item picker offers the 1,000 newest items.
- **Failures:** the seller sees "Failed to save collection." and the form keeps what they typed. This includes saving with an item that another seller has just deleted; reload the page to continue.
- **Two sellers at once:** the last save wins, so it can remove an item the other seller has just added.

## Where it lives

| Part                 | Location                                                                                                                                                                                                                      |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Routes               | `/admin/lists`, `/admin/lists/new`, `/admin/lists/[id]`                                                                                                                                                                       |
| Screens              | [collections-table.tsx](../../features/collections/collections-table.tsx), [collection-editor.tsx](../../features/collections/collection-editor.tsx), [collection-items.tsx](../../features/collections/collection-items.tsx) |
| Reads and writes     | [queries.ts](../../features/collections/queries.ts), [actions.ts](../../features/collections/actions.ts), [schema.ts](../../features/collections/schema.ts)                                                                   |
| Tables and functions | [lists](../../supabase/schemas/07_lists.sql), [list_items](../../supabase/schemas/08_list_items.sql), [save_list](../../supabase/schemas/15_save_list.sql)                                                                    |

## Tests

| Rule                                             | Covered by                                                     |
| ------------------------------------------------ | -------------------------------------------------------------- |
| COLLECTIONS-1, 2, 4, 5, 7, 8, 9                  | [collections.spec.ts](../../tests/collections.spec.ts)         |
| COLLECTIONS-3 (starts private)                   | [collections.spec.ts](../../tests/collections.spec.ts)         |
| COLLECTIONS-6 (list and count)                   | [catalog-filters.spec.ts](../../tests/catalog-filters.spec.ts) |
| Anonymous access to the number and `save_list`   | [catalog.spec.ts](../../tests/catalog.spec.ts)                 |
| COLLECTIONS-3 (private address), 4 (public page) | [browse.spec.ts](../../tests/browse.spec.ts)                   |
| COLLECTIONS-3 (home page hides private ones)     | Not covered                                                    |

## Known gaps

- None recorded.

## History

| Date       | Change                                                                   | Reference |
| ---------- | ------------------------------------------------------------------------ | --------- |
| 2026-12-24 | Buyers see the seller's order; before, the public page ignored it        |           |
| 2026-12-24 | A save is all or nothing; before, a failed save could empty a collection |           |
| 2026-12-24 | Shared links show a preview image                                        |           |
| 2026-12-24 | "Copy public link" and "Delete" in the table menu work again             |           |

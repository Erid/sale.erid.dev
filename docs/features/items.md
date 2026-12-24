# Items

**Status:** live

Sellers keep the inventory: what is for sale, in what condition and at what price. This page covers finding, deleting and importing items. The rules for the item form and its photos are written when that code moves here.

## Behaviour

- **ITEMS-1** The table shows items newest first, 50 per page, with price, status, condition and category. It names the customer with an open request or, without one, the one who bought the item last.
- **ITEMS-2** A seller filters by part of the name or address (slug), by category and by status, all together. The filters are part of the page's address, so reloading keeps them.
- **ITEMS-3** Deleting an item, after confirming, also deletes its photos, requests and sales and removes it from its collections. When it has requests or sales, the seller first sees how many.
- **ITEMS-4** A seller imports items from a CSV file with a header row, and can download a template. Only the name is required; an empty price is 0, quantity 1, currency USD and condition good.
- **ITEMS-5** The import creates every valid row and lists the others with their row number and the reason. Several rows can have the same name; each gets its own address.
- **ITEMS-6** `image_url` holds one or more photo addresses separated by "|". The first is the main photo. A photo that fails is reported, and its item is still created.
- **ITEMS-7** While a file is imported the seller sees how many rows are done. If the connection fails, the import stops and says from which row, because some of the next rows may already exist.

## Rules and limits

- **Access:** only signed-in sellers can write items and photos, enforced by row-level security.
- **Import fields:** name, description, price, currency, quantity, condition, location_area, comparison_url and image_url. Other columns are ignored. Categories, tags, collections and English text are added afterwards.
- **Import size:** no row limit. The browser sends 10 rows at a time, because the server has 20 seconds to answer. Leaving the page stops the import after the current rows.
- **Imported photos:** JPEG, PNG, WebP or GIF, up to 10 MB, and each has 8 seconds to download.
- **Importing a file twice** creates its items twice.
- **Failures:** if an item can't be deleted, it keeps its photos.

## Where it lives

| Part                 | Location                                                                                                                                                                                                                               |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Routes               | `/admin/items`, `/admin/items/import`, `/admin/items/new`, `/admin/items/[id]`                                                                                                                                                         |
| Table                | [items-table.tsx](../../features/items/items-table.tsx), [item-filters.tsx](../../features/items/item-filters.tsx), [item-menu.tsx](../../features/items/item-menu.tsx), [item-thumbnail.tsx](../../features/items/item-thumbnail.tsx) |
| Import               | [items-import.tsx](../../features/items/items-import.tsx), [import-photo.ts](../../features/items/import-photo.ts), [template](../../public/admin/items-template.csv)                                                                  |
| Form, until it moves | [item-form.tsx](../../components/admin/item-form.tsx), [image-uploader.tsx](../../components/admin/image-uploader.tsx)                                                                                                                 |
| Reads and writes     | [queries.ts](../../features/items/queries.ts), [actions.ts](../../features/items/actions.ts), [schema.ts](../../features/items/schema.ts)                                                                                              |
| Tables               | [items](../../supabase/schemas/04_items.sql), [item_images](../../supabase/schemas/05_item_images.sql)                                                                                                                                 |

## Tests

| Rule               | Covered by                                 |
| ------------------ | ------------------------------------------ |
| ITEMS-1 to 6       | [items.spec.ts](../../tests/items.spec.ts) |
| ITEMS-7 (stopping) | [items.spec.ts](../../tests/items.spec.ts) |

## Known gaps

- None recorded.

## History

| Date       | Change                                                                                      | Reference |
| ---------- | ------------------------------------------------------------------------------------------- | --------- |
| 2026-12-24 | Files over 500 rows are imported completely; before, the rest was dropped without a message |           |
| 2026-12-24 | Imported photos keep their real file type                                                   |           |
| 2026-12-24 | Deleting an item warns about its requests and sales                                         |           |

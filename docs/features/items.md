# Items

**Status:** live

Sellers keep the inventory: what is for sale, in what condition and at what price. They find, edit, delete and import items here.

## Behaviour

- **ITEMS-1** The table shows items newest first, 50 per page, with price, status, condition and category. It names the customer with an open request or, without one, the one who bought the item last.
- **ITEMS-2** A seller filters by part of the name or address (slug), by category and by status, all together, also when choosing them in quick succession. The filters are part of the page's address, so reloading keeps them.
- **ITEMS-3** Deleting an item, after confirming, also deletes its photos, requests and sales and removes it from its collections. When it has requests or sales, the seller first sees how many.
- **ITEMS-4** A seller imports items from a CSV file with a header row, and can download a template. Only the name is required; an empty price is 0, quantity 1, currency USD and condition good.
- **ITEMS-5** The import creates every valid row and lists the others with their row number and the reason. Several rows can have the same name; each gets its own address.
- **ITEMS-6** `image_url` holds one or more photo addresses separated by "|". The first is the main photo. A photo that fails is reported, and its item is still created.
- **ITEMS-7** While a file is imported the seller sees how many rows are done. If the connection fails, the import stops and says from which row, because some of the next rows may already exist.
- **ITEMS-8** A seller creates an item with a name, price, currency and condition, and optionally a category, collections, tags, photos and the fields under "Show more details". Only the name is required.
- **ITEMS-9** While creating, the address follows the name. When editing, it changes only if the seller changes it.
- **ITEMS-10** A field with an error is brought into view, even when it is under "Show more details". This includes an address that is already in use.
- **ITEMS-11** Saving stores the item, its tags and its collections together. If any part fails, nothing changes. The item goes last in a collection it is added to.
- **ITEMS-12** Photos chosen for a new item are uploaded after it is created. A photo that fails is named, and the seller can add it on the item's page, which opens next.
- **ITEMS-13** On an item's page, photo changes are saved at once, without "Save Item", and "Cancel" doesn't undo them. A seller adds photos, drags them into order, describes them and deletes them after confirming. Sorting also works by touch and keyboard.
- **ITEMS-14** Every item with photos has one main photo, which represents it in lists. The first photo starts as the main one, and the seller can choose another. If the main photo is deleted, the first of the rest replaces it.
- **ITEMS-15** A photo change that can't be saved is undone on screen, and the seller sees a message.

## Rules and limits

- **Access:** only signed-in sellers can write items and photos, enforced by row-level security.
- **Import fields:** name, description, price, currency, quantity, condition, location_area, comparison_url and image_url. Other columns are ignored. Categories, tags, collections and English text are added afterwards.
- **Import size:** no row limit. The browser sends 10 rows at a time, because the server has 20 seconds to answer. Leaving the page stops the import after the current rows.
- **Photos:** JPEG, PNG, WebP or GIF, up to 10 MB. An imported photo has 8 seconds to download. The browser sends the other photos straight to storage.
- **Importing a file twice** creates its items twice.
- **Prices and quantity:** 0 or more; an empty one is saved as 0. An empty comparison price means there is none.
- **Comparison link:** only an `http` or `https` address, in the form and the import. Others, such as `javascript:`, are refused as an invalid URL.
- **Failures:** if an item can't be deleted, it keeps its photos. If it can't be saved, the seller sees "Failed to save item." and the form keeps what they typed.

## Where it lives

| Part                 | Location                                                                                                                                                                                                                               |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Routes               | `/admin/items`, `/admin/items/import`, `/admin/items/new`, `/admin/items/[id]`                                                                                                                                                         |
| Table                | [items-table.tsx](../../features/items/items-table.tsx), [item-filters.tsx](../../features/items/item-filters.tsx), [item-menu.tsx](../../features/items/item-menu.tsx), [item-thumbnail.tsx](../../features/items/item-thumbnail.tsx) |
| Import               | [items-import.tsx](../../features/items/items-import.tsx), [import-photo.ts](../../features/items/import-photo.ts), [template](../../public/admin/items-template.csv)                                                                  |
| Form                 | [item-form.tsx](../../features/items/item-form.tsx), [item-form-details.tsx](../../features/items/item-form-details.tsx), [option-picker.tsx](../../features/items/option-picker.tsx)                                                  |
| Photos               | [photo-editor.tsx](../../features/items/photo-editor.tsx), [photo-card.tsx](../../features/items/photo-card.tsx), [upload-photo.ts](../../features/items/upload-photo.ts), [photo-actions.ts](../../features/items/photo-actions.ts)   |
| Reads and writes     | [queries.ts](../../features/items/queries.ts), [actions.ts](../../features/items/actions.ts), [schema.ts](../../features/items/schema.ts)                                                                                              |
| Tables and functions | [items](../../supabase/schemas/04_items.sql), [item_images](../../supabase/schemas/05_item_images.sql), [save_item](../../supabase/schemas/13_save_item.sql)                                                                           |

## Tests

| Rule     | Tests                                                                                                                                                                            |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ITEMS-1  | [items.spec.ts](../../tests/e2e/items.spec.ts)                                                                                                                                   |
| ITEMS-2  | [items.spec.ts](../../tests/e2e/items.spec.ts)                                                                                                                                   |
| ITEMS-3  | [items.spec.ts](../../tests/e2e/items.spec.ts), [items-table.stories.tsx](../../features/items/items-table.stories.tsx)                                                          |
| ITEMS-4  | [items.spec.ts](../../tests/e2e/items.spec.ts), [schema.test.ts](../../features/items/schema.test.ts)                                                                            |
| ITEMS-5  | [items.spec.ts](../../tests/e2e/items.spec.ts), [schema.test.ts](../../features/items/schema.test.ts), [items-import.stories.tsx](../../features/items/items-import.stories.tsx) |
| ITEMS-6  | [items.spec.ts](../../tests/e2e/items.spec.ts)                                                                                                                                   |
| ITEMS-7  | [items.spec.ts](../../tests/e2e/items.spec.ts)                                                                                                                                   |
| ITEMS-8  | [item-form.spec.ts](../../tests/e2e/item-form.spec.ts), [journey.spec.ts](../../tests/e2e/journey.spec.ts)                                                                       |
| ITEMS-9  | [item-form.spec.ts](../../tests/e2e/item-form.spec.ts)                                                                                                                           |
| ITEMS-10 | [item-form.spec.ts](../../tests/e2e/item-form.spec.ts), [item-form.stories.tsx](../../features/items/item-form.stories.tsx)                                                      |
| ITEMS-11 | [journey.spec.ts](../../tests/e2e/journey.spec.ts)                                                                                                                               |
| ITEMS-12 | [item-form.spec.ts](../../tests/e2e/item-form.spec.ts)                                                                                                                           |
| ITEMS-13 | [item-form.spec.ts](../../tests/e2e/item-form.spec.ts)                                                                                                                           |
| ITEMS-14 | [item-form.spec.ts](../../tests/e2e/item-form.spec.ts), [photos.test.ts](../../lib/photos.test.ts)                                                                               |
| ITEMS-15 | [item-form.spec.ts](../../tests/e2e/item-form.spec.ts), [photo-editor.stories.tsx](../../features/items/photo-editor.stories.tsx)                                                |

Not covered:

- ITEMS-1: the order, and 50 items per page.
- ITEMS-4: downloading the template.
- ITEMS-6: several photos for one item.
- ITEMS-9: the address stays when an existing item gets another name.
- ITEMS-13: sorting by touch.

## Known gaps

- None recorded.

## History

| Date       | Change                                                                                        | Reference |
| ---------- | --------------------------------------------------------------------------------------------- | --------- |
| 2026-12-25 | A comparison link must be `http` or `https`; before, any scheme was accepted                  | #3        |
| 2026-12-24 | Filters chosen in quick succession all apply; before, the second undid the first              | #26       |
| 2026-12-24 | Files over 500 rows are imported completely; before, the rest was dropped without a message   |           |
| 2026-12-24 | Imported photos keep their real file type                                                     |           |
| 2026-12-24 | Deleting an item warns about its requests and sales                                           |           |
| 2026-12-24 | An address already in use is shown when creating an item; before, saving seemed to do nothing |           |
| 2026-12-24 | Photos can be sorted by touch and keyboard, and deleting one asks first                       |           |
| 2026-12-24 | Photo changes that fail are reported and undone; before, the page showed them as saved        |           |

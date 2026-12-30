# Categories and tags

**Status:** live

Sellers classify items so buyers can filter a collection and find similar items. Categories and tags have the same fields and the same screen; an item has at most one category and any number of tags.

## Behaviour

- **TAXONOMY-1** A seller creates a category or tag with a Spanish name, an optional English name and an address (slug).
- **TAXONOMY-2** While creating, the address follows the name, and the seller can replace it before saving. When editing, it changes only if the seller changes it.
- **TAXONOMY-3** An address already in use is reported next to the field, and what the seller typed stays. A category and a tag can share an address.
- **TAXONOMY-4** The table shows how many items use each one.
- **TAXONOMY-5** Before deleting one that is in use, the seller sees how many items use it. The items stay, without that category or tag.
- **TAXONOMY-6** Buyers browsing in English see the English name, or the Spanish name when there is none.

## Rules and limits

- **Access:** anyone can read categories and tags. Only signed-in sellers can change them, enforced by row-level security.
- **Limits:** names have up to 200 characters. Addresses use lowercase letters, numbers and hyphens.
- **Shared links:** catalog filters use the address, so changing it breaks links that filter by the old one.
- **Failures:** the seller sees that it couldn't be saved or deleted, and nothing changes.

## Where it lives

| Part             | Location                                                                                                                                                             |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Routes           | `/admin/categories`, `/admin/tags`                                                                                                                                   |
| Screens          | [taxonomy-manager.tsx](../../features/taxonomy/taxonomy-manager.tsx), [term-form.tsx](../../features/taxonomy/term-form.tsx)                                         |
| Reads and writes | [queries.ts](../../features/taxonomy/queries.ts), [actions.ts](../../features/taxonomy/actions.ts), [schema.ts](../../features/taxonomy/schema.ts)                   |
| Tables           | [categories](../../supabase/schemas/tables/categories.sql), [tags](../../supabase/schemas/tables/tags.sql), [item_tags](../../supabase/schemas/tables/item_tags.sql) |

## Tests

| Rule       | Tests                                                                                                                                |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| TAXONOMY-1 | [taxonomy.spec.ts](../../tests/e2e/taxonomy.spec.ts)                                                                                 |
| TAXONOMY-2 | [taxonomy.spec.ts](../../tests/e2e/taxonomy.spec.ts)                                                                                 |
| TAXONOMY-3 | [taxonomy.spec.ts](../../tests/e2e/taxonomy.spec.ts)                                                                                 |
| TAXONOMY-4 | [taxonomy.spec.ts](../../tests/e2e/taxonomy.spec.ts)                                                                                 |
| TAXONOMY-5 | [taxonomy.spec.ts](../../tests/e2e/taxonomy.spec.ts)                                                                                 |
| TAXONOMY-6 | [localized.test.ts](../../i18n/localized.test.ts), [collection-page.stories.tsx](../../features/catalog/collection-page.stories.tsx) |

Not covered:

- TAXONOMY-3: a category and a tag with the same address.

## Known gaps

- None recorded.

## History

| Date       | Change                                                                                 | Reference |
| ---------- | -------------------------------------------------------------------------------------- | --------- |
| 2026-12-24 | An address typed while creating is saved; before, it was replaced by the automatic one |           |

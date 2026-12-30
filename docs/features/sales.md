# Sales

**Status:** live

Sellers record who asked for an item and follow it until it is paid and delivered. Buyers only see whether an item is available, requested or sold. The code and database call a request or sale a `customer_items` record.

## Behaviour

- **SALES-1** A seller records a request from the item's public page, for an existing customer or a new one, with optional notes. An item has at most one open request.
- **SALES-2** A new customer's phone that is already registered is reported next to the field. The existing customer doesn't change.
- **SALES-3** A seller marks an open request sold after confirming. That also records it as paid and delivered.
- **SALES-4** Payment and delivery can be recorded separately, in any order. An open request becomes a sale once it has both.
- **SALES-5** A seller cancels a request, or a sale that is unpaid or undelivered, after confirming. A completed sale is refunded instead. Either way the item returns to stock and the record stays in its history.
- **SALES-6** An item's status follows its records: sold if it has a sale, requested if it has an open request, otherwise available. A sold item can't be requested until it returns to stock.
- **SALES-7** A seller can also mark an available item sold without noting who bought it. It is recorded as a paid and delivered sale with no customer, and counts in revenue.
- **SALES-8** The sales page lists every request and sale, newest first, 50 per page. It filters by state or by what needs follow-up: open requests, and sales that are unpaid or undelivered. The filter is part of the page's address. A cancelled record shows no payment or delivery.
- **SALES-9** The sales page and the customer's page offer each record's next steps, also on a phone.
- **SALES-10** If a record changed since the page was opened and the action no longer applies, nothing is saved. The seller is told, and the page shows the current state.
- **SALES-11** On an item's public page, sellers also see everyone who requested or bought it, with dates and notes, and can call or write to the current customer.

## Rules and limits

- **Access:** only signed-in sellers can read or change records, enforced by row-level security. Anonymous visitors have no privileges on the table.
- **Payment and delivery** can be undone on the item's page. A sale stays a sale and needs follow-up again.
- **Refunds** can't be undone. The item can be requested again.
- **Quantity** is not tracked: one sale marks the whole item sold.
- **Dates:** shown in Costa Rica's time zone.
- **Failures:** the seller sees "Failed to update." and nothing changes. The request form keeps what they typed.

## Where it lives

| Part               | Location                                                                                                                                                                                  |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Routes             | `/admin/sales`, and the panel and history on `/i/[itemSlug]`                                                                                                                              |
| Sales page         | [sales-table.tsx](../../features/sales/sales-table.tsx)                                                                                                                                   |
| Item page          | [item-panel.tsx](../../features/sales/item-panel.tsx), [item-panel-customer.tsx](../../features/sales/item-panel-customer.tsx), [item-history.tsx](../../features/sales/item-history.tsx) |
| Requesting         | [request-dialog.tsx](../../features/sales/request-dialog.tsx), [customer-picker.tsx](../../features/sales/customer-picker.tsx)                                                            |
| Shared pieces      | [sale-actions.tsx](../../features/sales/sale-actions.tsx), [sale-badges.tsx](../../features/sales/sale-badges.tsx), [use-sale-action.ts](../../features/sales/use-sale-action.ts)         |
| Status rules       | [progress.ts](../../features/sales/progress.ts), [actions.ts](../../features/sales/actions.ts), [sync_item_availability](../../supabase/schemas/functions/sync_item_availability.sql)     |
| Reads and input    | [queries.ts](../../features/sales/queries.ts), [schema.ts](../../features/sales/schema.ts)                                                                                                |
| Table and function | [customer_items](../../supabase/schemas/tables/customer_items.sql), [request_item](../../supabase/schemas/functions/request_item.sql)                                                     |

## Tests

| Rule     | Tests                                                                                                                                                                                                                                                      |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SALES-1  | [customers.spec.ts](../../tests/e2e/customers.spec.ts), [sale-lifecycle.spec.ts](../../tests/e2e/sale-lifecycle.spec.ts)                                                                                                                                   |
| SALES-2  | [sale-lifecycle.spec.ts](../../tests/e2e/sale-lifecycle.spec.ts)                                                                                                                                                                                           |
| SALES-3  | [customers.spec.ts](../../tests/e2e/customers.spec.ts)                                                                                                                                                                                                     |
| SALES-4  | [sale-lifecycle.spec.ts](../../tests/e2e/sale-lifecycle.spec.ts), [sales.spec.ts](../../tests/e2e/sales.spec.ts)                                                                                                                                           |
| SALES-5  | [customers.spec.ts](../../tests/e2e/customers.spec.ts), [sale-lifecycle.spec.ts](../../tests/e2e/sale-lifecycle.spec.ts), [progress.test.ts](../../features/sales/progress.test.ts), [item-panel.stories.tsx](../../features/sales/item-panel.stories.tsx) |
| SALES-6  | [sale-lifecycle.spec.ts](../../tests/e2e/sale-lifecycle.spec.ts), [progress.test.ts](../../features/sales/progress.test.ts)                                                                                                                                |
| SALES-7  | [sale-lifecycle.spec.ts](../../tests/e2e/sale-lifecycle.spec.ts)                                                                                                                                                                                           |
| SALES-8  | [sales.spec.ts](../../tests/e2e/sales.spec.ts), [progress.test.ts](../../features/sales/progress.test.ts)                                                                                                                                                  |
| SALES-9  | [customers.spec.ts](../../tests/e2e/customers.spec.ts), [sale-lifecycle.spec.ts](../../tests/e2e/sale-lifecycle.spec.ts)                                                                                                                                   |
| SALES-10 | [localization.spec.ts](../../tests/e2e/localization.spec.ts), [sale-lifecycle.spec.ts](../../tests/e2e/sale-lifecycle.spec.ts), [sales-table.stories.tsx](../../features/sales/sales-table.stories.tsx)                                                    |
| SALES-11 | [sale-lifecycle.spec.ts](../../tests/e2e/sale-lifecycle.spec.ts), [item-history.stories.tsx](../../features/sales/item-history.stories.tsx)                                                                                                                |

Not covered:

- SALES-5: cancelling a sale that is unpaid or undelivered.
- SALES-8: newest first, and no payment or delivery on a cancelled record.

## Known gaps

- None recorded.

## History

| Date       | Change                                                                                                           | Reference |
| ---------- | ---------------------------------------------------------------------------------------------------------------- | --------- |
| 2026-12-29 | A phone that another seller registers at the same moment no longer gets that customer renamed                    | #7        |
| 2026-12-24 | Cancelled records on the sales page no longer show faded payment and delivery badges                             |           |
| 2026-12-24 | The "Refunded" badge is readable in dark mode                                                                    |           |
| 2026-12-24 | An outdated page can no longer cancel or change a completed sale                                                 |           |
| 2026-12-24 | Requesting an item with a registered phone no longer renames that customer                                       |           |
| 2026-12-24 | A sold item can't be requested; before, that hid the sale and could count it twice                               |           |
| 2026-12-24 | The sales page has its actions on phones and asks before selling or cancelling                                   |           |
| 2026-12-24 | A sale without a customer is recorded. Items marked sold that way before got a record dated at their last change |           |

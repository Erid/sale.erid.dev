# Customers

**Status:** live

Sellers keep the people who ask for or buy items: how to reach them, notes, and everything they have requested. Buyers never see this. Customers are also created while recording a request for an item.

## Behaviour

- **CUSTOMERS-1** A seller creates and edits a customer with a name, a phone number and optional notes.
- **CUSTOMERS-2** Each phone number belongs to one customer. A number already registered is reported next to the field, and what the seller typed stays.
- **CUSTOMERS-3** The list is ordered by name and can be searched by part of the name or phone. A phone is found written as shown ("8888-7777") or as stored ("+50688887777").
- **CUSTOMERS-4** The list shows how many of each customer's items are active, sold and cancelled, and the date of their latest request. Refunded sales count as sold.
- **CUSTOMERS-5** The list has links to call the customer or write to them on WhatsApp.
- **CUSTOMERS-6** A customer's page groups their items: active, completed, refunded and cancelled. A sale is active until it is both paid and delivered.
- **CUSTOMERS-7** From that page a seller marks a request sold or cancels it, after confirming, and marks a sale paid or delivered.
- **CUSTOMERS-8** A customer with any request or sale, even a cancelled one, can't be deleted. One without history can, after confirming.

## Rules and limits

- **Access:** only signed-in sellers can read or change customers, enforced by row-level security. Anonymous visitors have no privileges on the table.
- **Limits:** a name has up to 200 characters and notes up to 1,000. A phone is "+" followed by 7 to 15 digits, including the country code.
- **Dates:** shown in Costa Rica's time zone.
- **Deleting an item** also deletes its requests and sales, so they disappear from the customer's page.
- **Failures:** the seller sees that something went wrong, and nothing changes.

## Where it lives

| Part             | Location                                                                                                                                                                                                                                                                           |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Routes           | `/admin/customers`, `/admin/customers/new`, `/admin/customers/[id]`                                                                                                                                                                                                                |
| Screens          | [customers-table.tsx](../../features/customers/customers-table.tsx), [customer-form.tsx](../../features/customers/customer-form.tsx), [customer-activity.tsx](../../features/customers/customer-activity.tsx), [activity-record.tsx](../../features/customers/activity-record.tsx) |
| Reads and writes | [queries.ts](../../features/customers/queries.ts), [actions.ts](../../features/customers/actions.ts), [schema.ts](../../features/customers/schema.ts)                                                                                                                              |
| Status groups    | [activity-group.ts](../../features/customers/activity-group.ts)                                                                                                                                                                                                                    |
| Sale actions     | [sale-actions.tsx](../../features/sales/sale-actions.tsx), described in [Sales](sales.md)                                                                                                                                                                                          |
| Tables           | [customers](../../supabase/schemas/tables/customers.sql), [customer_items](../../supabase/schemas/tables/customer_items.sql)                                                                                                                                                       |

## Tests

| Rule        | Tests                                                                                                                                   |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| CUSTOMERS-1 | [customers.spec.ts](../../tests/e2e/customers.spec.ts)                                                                                  |
| CUSTOMERS-2 | [customers.spec.ts](../../tests/e2e/customers.spec.ts), [customer-form.stories.tsx](../../features/customers/customer-form.stories.tsx) |
| CUSTOMERS-3 | [customers.spec.ts](../../tests/e2e/customers.spec.ts)                                                                                  |
| CUSTOMERS-4 | [customers.spec.ts](../../tests/e2e/customers.spec.ts)                                                                                  |
| CUSTOMERS-5 | [customers-table.stories.tsx](../../features/customers/customers-table.stories.tsx)                                                     |
| CUSTOMERS-6 | [customers.spec.ts](../../tests/e2e/customers.spec.ts)                                                                                  |
| CUSTOMERS-7 | [customers.spec.ts](../../tests/e2e/customers.spec.ts)                                                                                  |
| CUSTOMERS-8 | [customers.spec.ts](../../tests/e2e/customers.spec.ts), [customer-form.stories.tsx](../../features/customers/customer-form.stories.tsx) |

Not covered:

- CUSTOMERS-4: the date of the latest request, and refunded sales counted as sold on their own.

## Known gaps

- The list loads up to 1,000 customers and has no pages.

## History

| Date       | Change                                                                                             | Reference |
| ---------- | -------------------------------------------------------------------------------------------------- | --------- |
| 2026-12-24 | Searching with commas or parentheses works instead of failing, and a phone is found as it is shown |           |

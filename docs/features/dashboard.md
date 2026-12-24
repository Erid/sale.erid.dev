# Dashboard

**Status:** live

The page sellers land on after signing in: what is in stock, what money came in and what to do next.

## Behaviour

- **DASHBOARD-1** It counts items in total, by status and by currency, and customers.
- **DASHBOARD-2** It shows three amounts, in dollars and colones separately: collected (paid sales), to collect (sold or delivered but not paid) and to deliver (paid but not delivered).
- **DASHBOARD-3** It lists every open request and incomplete sale, the longest waiting first, in three groups: awaiting payment, paid and awaiting delivery, and requested with nothing done yet.
- **DASHBOARD-4** A seller marks a record paid or delivered from the list, which offers only what is missing. When both are done, the record leaves the list, and a request becomes a sale ([SALES-4](sales.md#behaviour)).
- **DASHBOARD-5** It shows what the paid sales of each collection add up to. An item in two collections counts in both. Collections without paid sales are left out.

## Rules and limits

- **Access:** only signed-in sellers. Anonymous visitors can't call `dashboard_totals`.
- **Amounts** are never converted between currencies. Refunded and cancelled records don't count.
- **A paid request** counts as collected only once it is delivered, because it isn't a sale until then.
- **Limits:** the follow-up list shows up to 1,000 records.
- **Failures:** if the totals can't be read, the error page is shown, never wrong numbers.

## Where it lives

| Part             | Location                                                                                                                                                                                      |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Routes           | `/admin`                                                                                                                                                                                      |
| Screens          | [dashboard.tsx](../../features/dashboard/dashboard.tsx), [total-cards.tsx](../../features/dashboard/total-cards.tsx), [follow-up-section.tsx](../../features/dashboard/follow-up-section.tsx) |
| Reads            | [queries.ts](../../features/dashboard/queries.ts), and collection revenue in [collections](../../features/collections/queries.ts)                                                             |
| Follow-up groups | [progress.ts](../../features/sales/progress.ts)                                                                                                                                               |
| Function         | [dashboard_totals](../../supabase/schemas/16_dashboard_totals.sql)                                                                                                                            |

## Tests

| Rule        | Tests                                                                                                             |
| ----------- | ----------------------------------------------------------------------------------------------------------------- |
| DASHBOARD-1 | [dashboard.stories.tsx](../../features/dashboard/dashboard.stories.tsx)                                           |
| DASHBOARD-2 | [dashboard.spec.ts](../../tests/e2e/dashboard.spec.ts)                                                            |
| DASHBOARD-3 | [dashboard.spec.ts](../../tests/e2e/dashboard.spec.ts), [progress.test.ts](../../features/sales/progress.test.ts) |
| DASHBOARD-4 | [dashboard.spec.ts](../../tests/e2e/dashboard.spec.ts), [sales.spec.ts](../../tests/e2e/sales.spec.ts)            |
| DASHBOARD-5 | [sale-lifecycle.spec.ts](../../tests/e2e/sale-lifecycle.spec.ts)                                                  |

Also tested: signed-out visitors can't read the totals ([access.spec.ts](../../tests/e2e/access.spec.ts)).

Not covered:

- DASHBOARD-1: the counts by status, and of customers.
- DASHBOARD-2: amounts in dollars.
- DASHBOARD-3: the longest waiting first.
- DASHBOARD-5: an item in two collections.

## Known gaps

- Amounts use an item's current price, so changing the price of a sold item changes past revenue.

## History

| Date       | Change                                                                                            | Reference |
| ---------- | ------------------------------------------------------------------------------------------------- | --------- |
| 2026-12-24 | Totals stay right with more than 1,000 items or sales                                             |           |
| 2026-12-24 | Requests already paid or delivered appear under the step they still need, and count in its amount |           |
| 2026-12-24 | Sales without a customer count, including earlier ones                                            |           |

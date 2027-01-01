# Dashboard

**Status:** live

The page sellers land on after signing in: what to do next, what money came in and what is in stock.

## Behaviour

- **DASHBOARD-1** It counts items in total, by status and by currency, and customers.
- **DASHBOARD-2** It shows three amounts, in dollars and colones separately: collected (paid sales), to collect (sold or delivered but not paid) and to deliver (paid but not delivered).
- **DASHBOARD-3** It lists every open request and incomplete sale, the longest waiting first. Each says what it waits for: payment, delivery after payment, or a first answer.
- **DASHBOARD-4** A seller marks a record paid or delivered from the list, which offers only what is missing. When both are done, the record leaves the list, and a request becomes a sale ([SALES-4](sales.md#behaviour)).
- **DASHBOARD-5** It shows what the paid sales of each collection add up to. An item in two collections counts in both. Collections without paid sales are left out.
- **DASHBOARD-6** Tabs narrow the list to one of the three, with the number in each. Each record says how long it has waited, in days or, on the first day, hours. The wait counts from the last step: a delivery or sale for payment, a payment for delivery, and the request for an answer.

## Rules and limits

- **Access:** only signed-in sellers. Anonymous visitors can't call `dashboard_totals`.
- **Amounts** are never converted between currencies. Refunded and cancelled records don't count.
- **A paid request** counts as collected only once it is delivered, because it isn't a sale until then.
- **Limits:** the follow-up list shows up to 1,000 records.
- **Failures:** if the totals can't be read, the error page is shown, never wrong numbers.

## Not covered

- DASHBOARD-1: the counts by status, and of customers.
- DASHBOARD-2: amounts in dollars.
- DASHBOARD-5: an item in two collections.

## Known gaps

- Amounts use an item's current price, so changing the price of a sold item changes past revenue ([#20](https://github.com/Erid/sale.erid.dev/issues/20)).

## History

| Date       | Change                                                                                            | Reference                                              |
| ---------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| 2026-12-31 | One list with tabs replaces three groups, above the totals, and shows how long each record waits  | [#16](https://github.com/Erid/sale.erid.dev/issues/16) |
| 2026-12-31 | The longest wait counts from the last step; before, from the request                              | [#16](https://github.com/Erid/sale.erid.dev/issues/16) |
| 2026-12-24 | Totals stay right with more than 1,000 items or sales                                             |                                                        |
| 2026-12-24 | Requests already paid or delivered appear under the step they still need, and count in its amount |                                                        |
| 2026-12-24 | Sales without a customer count, including earlier ones                                            |                                                        |

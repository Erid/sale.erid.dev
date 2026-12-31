# Features

What each feature does, rule by rule, what no test covers yet, which gaps are known and how it got here. A page changes in the same commit or pull request as the behaviour it describes ([contributor rules](../../AGENTS.md#keep-the-feature-docs-true)). New pages start from the [template](_template.md).

The code of a page is in the folder of `features/` with the same name; for Localization it is in `i18n/` and `messages/`. Tests name the rules they prove, so a rule's number finds them:

```sh
git grep -nw CART-7 -- '*.ts' '*.tsx'
```

| Feature                            | Rule prefix   | Purpose                                                         | Status |
| ---------------------------------- | ------------- | --------------------------------------------------------------- | ------ |
| [Catalog](catalog.md)              | `CATALOG`     | Buyers browse public collections, search, filter and open items | Live   |
| [Cart and checkout](cart.md)       | `CART`        | Buyers collect items and send a WhatsApp request                | Live   |
| [Items](items.md)                  | `ITEMS`       | Sellers create, edit, import and photograph items               | Live   |
| [Collections](collections.md)      | `COLLECTIONS` | Sellers group items into shareable public or private lists      | Live   |
| [Sales](sales.md)                  | `SALES`       | Sellers track requests, payment, delivery and refunds           | Live   |
| [Customers](customers.md)          | `CUSTOMERS`   | Sellers keep buyers and their history                           | Live   |
| [Categories and tags](taxonomy.md) | `TAXONOMY`    | Sellers manage how items are classified                         | Live   |
| [Dashboard](dashboard.md)          | `DASHBOARD`   | Sellers see stock, revenue and what needs follow-up             | Live   |
| [Accounts](accounts.md)            | `ACCOUNTS`    | Sellers sign in; everyone else stays out                        | Live   |
| [Localization](localization.md)    | `LOCALE`      | The site works in English and Spanish                           | Live   |

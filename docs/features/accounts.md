# Accounts

**Status:** live

Sellers sign in to manage the sale; everyone else stays out. Buyers never need an account.

## Behaviour

- **ACCOUNTS-1** A seller signs in with an email and a password, and lands on the dashboard. Someone already signed in skips the sign-in page.
- **ACCOUNTS-2** A wrong email or password gets one message that doesn't say which was wrong. A server that can't be reached gets a different one.
- **ACCOUNTS-3** Every page under `/admin` sends a visitor to the sign-in page, also when the session ends while a seller moves between screens.
- **ACCOUNTS-4** A seller stays signed in between visits. The session renews itself.
- **ACCOUNTS-5** Signing out ends the session on that device only. If it fails, the seller is told and stays signed in.
- **ACCOUNTS-6** There is no sign-up, for people or anonymously. Accounts are created in Supabase.
- **ACCOUNTS-7** Every seller screen is in the menu, and the current one is marked. On a phone, the most used are tabs and the rest are under "More".
- **ACCOUNTS-8** The sign-in page, seller screens and unknown addresses under `/admin` don't show the shop's header.

## Rules and limits

- **Access:** every account is a seller with full access; there are no roles ([ADR-003](../architecture.md#adr-003-every-signed-in-account-is-a-seller)). Row-level security enforces it in the database. The redirect only decides what to show.
- **Passwords** go from the browser straight to Supabase. They never appear in an address, even if the form is sent before the page is ready.
- **Search engines:** the sign-in page asks not to be indexed, and `robots.txt` excludes `/admin/`.

## Where it lives

| Part                 | Location                                                                                                                                          |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Routes               | `/admin/login`, and `app/[locale]/admin/(protected)/layout.tsx` around every seller screen                                                        |
| Session and redirect | [proxy.ts](../../proxy.ts), [queries.ts](../../features/accounts/queries.ts)                                                                      |
| Sign-in              | [login-form.tsx](../../features/accounts/login-form.tsx), [schema.ts](../../features/accounts/schema.ts)                                          |
| Menu and sign-out    | [seller-shell.tsx](../../features/accounts/seller-shell.tsx), [screens.ts](../../features/accounts/screens.ts)                                    |
| Settings             | `[auth]` in [config.toml](../../supabase/config.toml) for local use; the hosted project has its own ([guide](../deploy.md#seller-account-access)) |

## Tests

| Rule       | Tests                                                                                                                          |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------ |
| ACCOUNTS-1 | [accounts.spec.ts](../../tests/e2e/accounts.spec.ts)                                                                           |
| ACCOUNTS-2 | [accounts.spec.ts](../../tests/e2e/accounts.spec.ts), [login-form.stories.tsx](../../features/accounts/login-form.stories.tsx) |
| ACCOUNTS-3 | [accounts.spec.ts](../../tests/e2e/accounts.spec.ts)                                                                           |
| ACCOUNTS-4 | [accounts.spec.ts](../../tests/e2e/accounts.spec.ts)                                                                           |
| ACCOUNTS-5 | [accounts.spec.ts](../../tests/e2e/accounts.spec.ts)                                                                           |
| ACCOUNTS-6 | [access.spec.ts](../../tests/e2e/access.spec.ts)                                                                               |
| ACCOUNTS-7 | [accounts.spec.ts](../../tests/e2e/accounts.spec.ts)                                                                           |
| ACCOUNTS-8 | [accounts.spec.ts](../../tests/e2e/accounts.spec.ts)                                                                           |

Not covered:

- ACCOUNTS-1: someone already signed in skips the sign-in page.
- ACCOUNTS-6: anonymous sign-in is off.

## Known gaps

- After signing in, a seller always lands on the dashboard, not on the page they first asked for.
- There is no "forgot password". The password is changed in Supabase.

## History

| Date       | Change                                                                                              | Reference |
| ---------- | --------------------------------------------------------------------------------------------------- | --------- |
| 2026-12-24 | The password can no longer end up in the address when the form is sent early                        |           |
| 2026-12-24 | A session that ends while working leads to the sign-in page; before, screens failed or looked empty |           |
| 2026-12-24 | Signing out leaves other devices signed in, and says so when it fails                               |           |
| 2026-12-24 | A lost connection is no longer reported as a wrong password                                         |           |

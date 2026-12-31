# Localization

**Status:** live

The whole site works in English and Spanish, for buyers and sellers.

## Behaviour

- **LOCALE-1** Every page's address starts with its language, `/en` or `/es`, so a shared link opens in the language it was shared in.
- **LOCALE-2** An address without a language goes to the visitor's last choice or, on a first visit, to the browser's language. Any other language gets English.
- **LOCALE-3** The language button shows the same page in the other language and keeps its filters. Buyers have it in the header; sellers have it in the menu and on the sign-in page.
- **LOCALE-4** Every text the site writes, including errors, comes in both languages.
- **LOCALE-5** Sellers write names and descriptions in Spanish and can add English. English pages show the Spanish text when there is no English one.
- **LOCALE-6** The page tells browsers and screen readers its language.

## Rules and limits

- **Prices** keep the format of their currency in both languages ([format-price.ts](../../lib/format-price.ts)).
- **Dates** use Costa Rica's time zone and the page's language ([format-date.ts](../../lib/format-date.ts)).
- **Not translated:** a collection's name and description have one language.
- **Checks:** `pnpm typecheck` fails when a screen uses a message that doesn't exist or when one language lacks a message the other has. It can't tell whether a translation is right, or see validation messages, whose names come from the schemas.

## Not covered

- LOCALE-2: a browser in any other language gets English.

## Known gaps

- None recorded.

## History

| Date       | Change                                                         | Reference |
| ---------- | -------------------------------------------------------------- | --------- |
| 2026-12-24 | Switching language keeps the filters                           |           |
| 2026-12-24 | Sellers can switch language from the menu and the sign-in page |           |
| 2026-12-24 | The type check catches missing translations                    |           |

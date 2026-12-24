# Feature name

**Status:** live, partial or planned

One or two sentences: who this is for and what it solves.

## Behaviour

Numbered rules, each one a statement that can be checked in the running app. Never renumber or reuse a number. A dropped rule stays, as "**NAME-3** Removed." with the reason.

- **NAME-1** A visitor can …
- **NAME-2** When …, the seller sees …

## Rules and limits

- **Access:** who can read and change this, and what enforces it.
- **Limits:** sizes, counts, formats.
- **Failures:** what the person sees when it goes wrong, and what state the data is left in.

## Where it lives

| Part                 | Location |
| -------------------- | -------- |
| Routes               |          |
| Code                 |          |
| Tables and functions |          |

## Tests

`pnpm fix` writes this table from the rule numbers in test names. List by hand what no test proves; a rule without any test has to be there.

| Rule | Tests |
| ---- | ----- |

Not covered:

- NAME-1: the part that no test proves.

## Known gaps

- None. Link a GitHub issue for each gap.

## History

| Date       | Change | Reference |
| ---------- | ------ | --------- |
| YYYY-MM-DD |        | #issue    |

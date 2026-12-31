# Design

How the site should feel, and which piece to use when. Values such as colours, sizes and shadows are in [globals.css](../app/globals.css), and Storybook shows the components in their states (`pnpm storybook`).

## Character

Cozy, curated, boutique resale: a warm vintage market with an editor's eye. Most buyers come from a link that a friend or relative shared, on a phone. The site should be inviting, put photos first and feel trustworthy at once.

It should never feel corporate, sterile or like a dashboard template, nor like Amazon or Facebook Marketplace. The seller's screens share the same warmth, but are denser and quieter.

## Type

- **Fraunces**, the serif, is for headings, the brand and amounts that stand out, such as the price on an item's page. It looks best semibold or bold, never heavier.
- **Plus Jakarta Sans** is for everything else.
- A small uppercase label above a title or a group is an eyebrow. Use it sparingly.

## Colour

Use the names from `globals.css`, chosen by meaning. They change with the theme by themselves.

| Colour     | Means                                                       |
| ---------- | ----------------------------------------------------------- |
| Terracotta | The brand and the main action (`primary` is the same tone)  |
| Sage       | Good or done: available, like new, paid, delivered, savings |
| Amber      | Waiting or worth a look: requested, fair condition          |
| Stone      | Over: sold, needs repair                                    |
| Red        | Errors and deleting (`destructive`)                         |

Terracotta also marks good and excellent condition and an item's area, and sage its category. Two colours are outside this list: WhatsApp's green on its icon, and purple for a refund.

If a meaning has no colour yet, add a name to `globals.css` for both themes instead of a one-off value.

## Which component when

| For                                 | Use                                                                                                         |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| A buyer's main action               | `Button` with `pill`, once per screen. A second choice beside it is `pill-outline`.                         |
| A seller's main action              | `Button` as it is, with `outline` for the second choice                                                     |
| Icons in a toolbar, quiet links     | `Button` with `ghost`                                                                                       |
| A filter that is on or off          | [Chip](../components/chip.tsx)                                                                              |
| An item's status or condition       | [ItemStatusBadge](../components/item-status-badge.tsx), [ConditionBadge](../components/condition-badge.tsx) |
| A sale's state, payment, delivery   | [sale-badges.tsx](../features/sales/sale-badges.tsx)                                                        |
| Any other short label               | `Badge`, with the variant that has the right meaning                                                        |
| An amount of money                  | [Price](../components/price.tsx)                                                                            |
| The title of a section, in the shop | [SectionHeader](../components/section-header.tsx)                                                           |
| The title of a seller's page        | [PageHeader](../components/page-header.tsx)                                                                 |
| Nothing to show                     | [EmptyState](../components/empty-state.tsx) in the shop. In a seller's table, one muted line is enough.     |
| A form field                        | [Field](../components/field.tsx), which connects the label, hint and error                                  |
| Something that is hard to undo      | [ConfirmDialog](../components/confirm-dialog.tsx)                                                           |

If none fits, look in `components/` before writing the classes again.

## Surfaces and space

- **Depth comes from soft, warm shadows,** and borders are faint if there are any: `shadow-soft` for small things, `shadow-card` for cards and `shadow-lift` while hovering. Tailwind's own shadows are grey and look cold here.
- **Corners are generous.** Cards and photos are clearly rounded; chips, badges and buyers' buttons are full pills.
- **When in doubt, add space.** An item card is the exception, because two have to fit side by side on a phone.
- **Photos reach the edges of their card.** In a collection and on an item's page they also keep their proportions; covers and thumbnails are cropped.

## Motion

Motion answers what someone does: a card lifts, a photo grows slightly. Keep it short and small, and never let it move the layout. Apart from loading, only the small dot on the home page repeats; don't add more. `globals.css` turns motion off for people who ask their device for less.

## Light, dark and contrast

Dark mode is charcoal, not black, and cards stay lighter than the page. `pnpm test:stories` checks the contrast of every story in both themes. The usual reason it fails is text faded with `opacity`; use `text-muted-foreground` instead.

## Avoid

- Tailwind's colour scales, `bg-white`, `text-black` or a hex value where a named colour has the meaning.
- `shadow-md`, `shadow-lg` and bare `rounded` on cards and photos.
- Rebuilding a chip, badge or price by hand.
- Two main actions on one screen.
- Colour as the only sign of a state. Always say it in words too.

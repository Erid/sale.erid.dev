# Design

How the site should feel, and which piece to use when. Values such as colours, sizes and shadows are in [globals.css](../app/globals.css), and Storybook shows the components in their states (`pnpm storybook`).

## Character

A calm, organized and approachable personal sale. The look is called **Botanical Slate**: cool mist, deep spruce and thin borders. Most buyers arrive on a phone from a link that a friend shared, and may never see the home page. Photos lead, an item's state is clear at a glance, and the way back is always visible.

It should never feel corporate, nor like a crowded marketplace. The seller's screens use the same system, but are denser and lead with what needs doing next.

## Brand

The mark is four staggered tiles beside the wordmark `sale.erid`, which is also the address. Use [BrandMark](../components/brand-mark.tsx), which follows the theme. Don't stretch, outline or recolour it. `app/icon.png`, `app/apple-icon.png` and the picture that chats show for a link (`public/share-image.png`) repeat it, so change them together.

## Type

- **Plus Jakarta Sans** is for everything people read: headings, labels, text and prices. Headings are bold or extra bold, with slightly tight letters.
- **Geist Mono** is for small facts: counts, an item's category, how long something has waited and the figures of a slider. Use it sparingly.
- Numbers that line up or change use `tabular-nums`. A price never breaks across lines.
- `label-mono` is the small uppercase label above a group.

## Colour

Use the names from `globals.css`, chosen by meaning. They change with the theme by themselves.

| Colour                       | Means                                                                 |
| ---------------------------- | --------------------------------------------------------------------- |
| Spruce (`primary`)           | The brand, the main action and focus                                  |
| Spruce tint (`primary-tint`) | What is chosen or counted: active filters, the current screen, totals |
| Sage                         | Good or done: available, paid, delivered, savings                     |
| Amber                        | Waiting or a warning: requested, to deliver, unavailable in the cart  |
| Stone                        | Over: sold                                                            |
| Coral (`urgent`)             | Late: money to collect. `destructive` is for errors and deleting      |

Outside this list, `channel-wa` and `channel-tg` are the greens and blues of WhatsApp and Telegram, only for their icons.

If a meaning has no colour yet, add a name to `globals.css` for both themes instead of a one-off value.

## Which component when

| For                                 | Use                                                                                                              |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| The main action                     | `Button`, once per screen, or once per record in a queue. A second choice beside it is `outline`.                |
| A buyer's main action               | The same, with `size="xl"`                                                                                       |
| Icons in a toolbar, quiet links     | `Button` with `ghost`                                                                                            |
| A filter that is on or off          | [Chip](../components/chip.tsx)                                                                                   |
| Whether an item can be bought       | [ItemStatusBadge](../components/item-status-badge.tsx): a dot and a word on a tint                               |
| An item's condition                 | [ConditionBadge](../components/condition-badge.tsx): three bars and a word, without a background                 |
| A sale's state, payment, delivery   | [sale-badges.tsx](../features/sales/sale-badges.tsx)                                                             |
| Any other short label               | `Badge`, with the variant that has the right meaning                                                             |
| An amount of money                  | [Price](../components/price.tsx)                                                                                 |
| The title of a section, in the shop | [SectionHeader](../components/section-header.tsx)                                                                |
| The title of a seller's page        | [PageHeader](../components/page-header.tsx)                                                                      |
| Nothing to show                     | [EmptyState](../components/empty-state.tsx) in the shop. In a seller's table or queue, one muted line is enough. |
| A form field                        | [Field](../components/field.tsx), which connects the label, hint and error                                       |
| Something that is hard to undo      | [ConfirmDialog](../components/confirm-dialog.tsx)                                                                |

If none fits, look in `components/` before writing the classes again.

## Surfaces and photos

- **Thin borders give the structure.** Shadows are only for what floats: `shadow-soft` for small things and `shadow-card` for sheets, dialogs and menus. A card shows it can be opened with a stronger border while hovering, and doesn't move.
- **Corners:** cards use `rounded-2xl`, photos inside them `rounded-md`, and sheets from the bottom `rounded-3xl`. Buttons, chips, badges and the search field are full pills.
- **An item card has three parts,** so facts never compete: the status and category on top, the photo inset below it, and then the title, price and condition.
- **Photos keep their proportions** in a collection. Covers, thumbnails and the large photo on an item's page are cropped to a set height, and the photo viewer shows the whole picture.
- **Nothing important waits for a mouse.** Condition, the enlarge button and every action are visible on a phone. Buttons a buyer taps are at least 42 pixels high.

## Motion

Motion answers what someone does: a colour or a border changes within 150 ms, and a sheet slides in. Nothing repeats, except while loading, and nothing moves the layout. `globals.css` turns motion off for people who ask their device for less.

## Light, dark and contrast

Dark mode is deep slate, not black, and cards stay lighter than the page. `pnpm test:stories` checks the contrast of every story in both themes. The usual reason it fails is text faded with `opacity`; use `text-muted-foreground` instead.

## Avoid

- Tailwind's colour scales, `bg-white`, `text-black` or a hex value where a named colour has the meaning.
- Tailwind's own shadows (`shadow-md`, `shadow-lg`), which are grey.
- Rebuilding a chip, badge or price by hand.
- A status and a condition that look alike.
- Adding dollars and colones together. The price filter may compare them, but every price and total keeps its currency.
- Colour as the only sign of a state. Always say it in words too.

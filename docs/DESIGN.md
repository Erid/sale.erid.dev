# Design System

This document is the canonical reference for the visual design language of `sale.erid.dev`.  
Read it before adding any new UI — every decision made here has a reason.

---

## Vibe

**Cozy, curated, boutique resale.** Think warm vintage market meets modern editorial.

The app should feel like it was designed with care — not generated from a dashboard template. The primary audience browses on mobile, often sharing links with family and friends. The experience should be inviting, image-first, and immediately trustworthy.

**Do not let it feel:** corporate, sterile, enterprise, generic SaaS, or like Amazon / Facebook Marketplace.

---

## Typography

Two fonts. Use them consistently.

| Role                                  | Font                         | CSS variable                    | Tailwind class |
| ------------------------------------- | ---------------------------- | ------------------------------- | -------------- |
| Headings, display, prices, brand mark | **Fraunces** (serif)         | `var(--font-fraunces)`          | `font-serif`   |
| Body, UI, labels, buttons             | **Plus Jakarta Sans** (sans) | `var(--font-plus-jakarta-sans)` | `font-sans`    |
| Code, monospace values                | Geist Mono                   | `var(--font-geist-mono)`        | `font-mono`    |

`h1`, `h2`, `h3` inherit `font-serif` globally via `globals.css`. `font-heading` also maps to Fraunces, so all shadcn `CardTitle` elements use it automatically.

### Scale guidelines

| Use                  | Size                   | Weight                                    |
| -------------------- | ---------------------- | ----------------------------------------- |
| Page hero title      | `text-5xl sm:text-6xl` | `font-semibold`                           |
| Section heading (h2) | `text-2xl–text-3xl`    | `font-semibold`                           |
| Card title           | `text-sm–text-base`    | `font-medium` (serif)                     |
| Item detail title    | `text-4xl sm:text-5xl` | `font-semibold`                           |
| Price display        | Match heading size     | `font-bold` (serif)                       |
| Body / description   | `text-base`            | `font-normal` (sans), `leading-relaxed`   |
| Labels / eyebrows    | `text-xs`              | `font-semibold uppercase tracking-widest` |
| Muted secondary      | `text-sm`              | `text-muted-foreground`                   |

**Never use `font-black` or `font-extrabold` in the serif.** Fraunces looks best at `font-semibold` to `font-bold`.

---

## Color Tokens

All tokens are defined in `app/globals.css` and available as both CSS variables and Tailwind utilities.

### Core shadcn tokens (warm overrides)

| Token                | Light value             | Purpose                                         |
| -------------------- | ----------------------- | ----------------------------------------------- |
| `--background`       | `oklch(0.975 0.012 75)` | Warm sand canvas                                |
| `--card`             | `oklch(0.995 0.005 80)` | Light cream cards (slightly warmer than canvas) |
| `--foreground`       | `oklch(0.18 0.01 50)`   | Deep warm charcoal text                         |
| `--muted-foreground` | `oklch(0.50 0.02 60)`   | Secondary / helper text                         |
| `--primary`          | `oklch(0.52 0.13 32)`   | Muted terracotta — all primary CTAs, accents    |
| `--border`           | `oklch(0.90 0.010 70)`  | Soft beige border                               |
| `--muted`            | `oklch(0.92 0.008 72)`  | Light linen surface                             |
| `--destructive`      | `oklch(0.52 0.21 25)`   | Warm red                                        |

### Semantic brand tokens

These are the key additions. Use them for anything that needs a named emotion or meaning.

| Token             | Tailwind                           | Light                | Purpose                                          |
| ----------------- | ---------------------------------- | -------------------- | ------------------------------------------------ |
| `--terracotta`    | `bg-terracotta`, `text-terracotta` | Muted red-orange     | Primary brand color, same hue as `--primary`     |
| `--terracotta-fg` | `text-terracotta-fg`               | White                | Text on terracotta backgrounds                   |
| `--sage`          | `bg-sage`                          | Muted green          | Category chips, location badges, positive status |
| `--sage-fg`       | `text-sage-fg`                     | Dark green           | Text on sage backgrounds                         |
| `--amber-warm`    | `bg-amber-warm`                    | Warm amber           | "Requested" / pending states                     |
| `--amber-warm-fg` | `text-amber-warm-fg`               | Dark amber           | Text on amber backgrounds                        |
| `--stone`         | `bg-stone`                         | Warm light gray      | "Sold" / unavailable states                      |
| `--stone-fg`      | `text-stone-fg`                    | Medium gray          | Text on stone backgrounds                        |
| `--ink`           | `bg-ink`, `text-ink`               | Deep charcoal        | High-contrast text or icon tint                  |
| `--cream`         | `bg-cream`                         | Near-white warm      | Card / sheet backgrounds                         |
| `--sand`          | `bg-sand`                          | Warm off-white       | Canvas / page background                         |
| `--linen`         | `bg-linen`                         | Slightly darker warm | Section bands, list header gradient start        |

### What not to use

- Do not use raw Tailwind color scales (`green-100`, `amber-200`, etc.) for status or condition badges — use the semantic tokens above.
- Do not use `bg-white` for card backgrounds — use `bg-card` or `bg-cream`.
- Do not use `text-black` — use `text-foreground` or `text-ink`.
- Do not add new one-off hex colors. Extend the token set in `globals.css` if you genuinely need a new semantic value.

---

## Badge Variants

Badges live in `components/ui/badge.tsx`. Use the `variant` prop — never manually reconstruct badge styles.

| Variant       | When to use                               |
| ------------- | ----------------------------------------- |
| `terracotta`  | Primary brand callouts, CTAs-as-badges    |
| `sage`        | Category, location, "available", positive |
| `amber`       | "Requested", pending, warnings            |
| `stone`       | "Sold", unavailable, muted                |
| `ink`         | Neutral informational                     |
| `secondary`   | Generic secondary content                 |
| `outline`     | Tags, pills that need a subtle border     |
| `default`     | Primary filled (uses `--primary`)         |
| `destructive` | Errors, delete confirmations              |

### Condition → Badge mapping

| Condition           | Variant      |
| ------------------- | ------------ |
| `new`, `like_new`   | `sage`       |
| `excellent`, `good` | `terracotta` |
| `fair`              | `amber`      |
| `needs_repair`      | `stone`      |

### Availability → Badge mapping

| Status      | Variant |
| ----------- | ------- |
| `available` | `sage`  |
| `requested` | `amber` |
| `sold`      | `stone` |

---

## Button Variants

Buttons live in `components/ui/button.tsx`.

| Variant        | When to use                                                                         |
| -------------- | ----------------------------------------------------------------------------------- |
| `pill`         | Primary CTA (Add to Cart, Checkout). Full-radius, filled terracotta, `shadow-soft`. |
| `pill-outline` | Secondary CTA alongside a `pill` button (WhatsApp request, back actions).           |
| `default`      | Standard square-ish primary button.                                                 |
| `outline`      | Standard secondary.                                                                 |
| `ghost`        | Toolbar actions, destructive text links.                                            |
| `chip`         | Small toggleable pill (used in filters — prefer the `<Chip>` component instead).    |

Primary CTAs on public-facing pages should always use `variant="pill"`. The `default` variant is acceptable inside admin forms.

---

## The `<Chip>` Component

`components/ui/chip.tsx` is the unified pill toggle for filter bars, category rails, and tag rows.

```tsx
<Chip active={filters.category === c.slug} onClick={() => onChange(c.slug)}>
  {c.name}
</Chip>
```

- `active={true}` renders: filled terracotta background, white text, `shadow-soft`
- `active={false}` renders: `bg-card`, `border-border`, `hover:bg-muted`

**Never reconstruct this pattern inline.** If you find yourself writing `rounded-full border px-3.5 py-1.5 ...` with conditional classes for active state, use `<Chip>` instead.

---

## The `<SectionHeader>` Component

`components/ui/section-header.tsx` handles eyebrow + serif title + optional description + optional action.

```tsx
<SectionHeader
  eyebrow="You might also love"
  title="Related Items"
  description="More from the same collection."
  action={<Button size="sm">See all</Button>}
/>
```

Use it for the sections of a public page. Seller pages use `<PageHeader>` from `components/page-header.tsx`: a serif `h1` with an optional description and action.

---

## Shadows

Three shadow levels. All are warm-tinted (brownish-amber tint at very low opacity), not neutral gray.

| Class         | CSS variable    | When to use                                     |
| ------------- | --------------- | ----------------------------------------------- |
| `shadow-soft` | `--shadow-soft` | Resting state for cards, buttons, thumbnails    |
| `shadow-card` | `--shadow-card` | Cards at rest — slightly more visible than soft |
| `shadow-lift` | `--shadow-lift` | Hover state lift effect                         |

The hover pattern on interactive cards:

```css
/* Tailwind */
shadow-card hover:shadow-lift hover:-translate-y-1 transition-all duration-300
```

**Never use Tailwind's built-in `shadow`, `shadow-md`, `shadow-lg`** for product cards or interactive surfaces — they use gray shadows that fight the warm palette.

---

## Radii

The base `--radius` is `1rem`. All radii scale from it:

| Token          | Value     | Tailwind      | Use                                         |
| -------------- | --------- | ------------- | ------------------------------------------- |
| `--radius-sm`  | `0.5rem`  | `rounded-sm`  | Tiny badges, chips                          |
| `--radius-md`  | `0.75rem` | `rounded-md`  | Inputs, small buttons                       |
| `--radius-lg`  | `1rem`    | `rounded-lg`  | Default                                     |
| `--radius-xl`  | `1.5rem`  | `rounded-xl`  | Admin thumbnails, table image cells         |
| `--radius-2xl` | `2rem`    | `rounded-2xl` | Item cards                                  |
| `--radius-3xl` | `2.5rem`  | `rounded-3xl` | Gallery main image, list cards              |
| `--radius-4xl` | `3rem`    | `rounded-4xl` | Large hero containers                       |
| `rounded-full` | 9999px    | —             | Chips, badges, pill buttons, avatar circles |

**Never use `rounded` (which gives 0.25rem) on any card or image.**

---

## Spacing Philosophy

Breathable and premium. When in doubt, add more space.

- Cards: `p-4` (tight) to `p-5` (default) to `p-6` (hero)
- Section padding: `py-12 sm:py-16` on public pages
- Gap between cards: `gap-3` (dense masonry) to `gap-6` (collections grid)
- Between form fields: `space-y-4` to `space-y-6`
- Page container: `container mx-auto px-4` — always, no exceptions

Do not use `p-2` or `p-3` for card content. The bare minimum for a card body is `p-4`, except the item card, which is narrow on a phone.

---

## Motion

Subtle and purposeful. Every animation has a reason.

| Pattern                               | Implementation                                                      |
| ------------------------------------- | ------------------------------------------------------------------- |
| Card hover lift                       | `hover:-translate-y-1 transition-all duration-300`                  |
| Image zoom on card hover              | `group-hover:scale-[1.04] transition-transform duration-500`        |
| Condition badge fade-in on card hover | `opacity-0 group-hover:opacity-100 transition-opacity duration-200` |
| Drawer / sheet open                   | Handled by shadcn/vaul — do not override                            |
| Skeleton loading                      | `animate-pulse` via the `<Skeleton>` component                      |

**Avoid:** `animate-bounce`, `animate-spin` on content (only on loading spinners), CSS keyframe animations for layout shifts, or any motion with a duration > 600ms.

---

## Component Patterns

### Item Card

Every item card follows this structure:

```
<card> rounded-2xl shadow-card hover:shadow-lift hover:-translate-y-1
  <image> w-full h-auto, no padding, edge-to-edge
    [sold ribbon, absolute top-right]
    [status badge, absolute bottom-left — always visible if sold/requested]
    [condition badge, absolute bottom-left — hover-reveal if available]
  <footer> px-3.5 py-3
    <h2> font-serif font-medium text-sm
    <Price> font-bold text-sm text-primary
```

Do not add borders to cards. The `shadow-card` provides all the visual separation needed.

### Price Display

Always use the `<Price>` component from `components/price.tsx`. Never format currency manually. Pass `amount` and `currency` — the component handles `USD` vs `CRC` formatting.

### Status Badges in Context

On a card: overlay on the image (position absolute), always visible for `sold`/`requested`.  
On a detail page: inline chip row, next to category and location.  
In admin tables: inline using the `<ItemStatusBadge>` component.

### Empty States

Always use `<EmptyState>` from `components/empty-state.tsx`. Pass at minimum `title`; optionally `description`, `action`, and `icon`. Do not use raw `<p>` tags or anonymous icons for empty states.

---

## Page Layout Patterns

### Public pages

```
<header> sticky, h-16, backdrop-blur, control cluster pill
  [brand mark SVG + serif wordmark]
  [rounded pill: cart button | separator | locale switcher | theme toggle]
<main>
  [page hero section — gradient/linen band]
  [content section — container mx-auto px-4 py-12]
```

### List / catalog page

```
<section> linen-to-background gradient hero
  [eyebrow: item count]
  [serif h1: list name]
  [description: muted-foreground]
  [cover image strip: 3 thumbnails, fading opacity]
<sticky filter bar> -mx-4 px-4, soft bottom fade, not a full-width line
<masonry grid> ItemMasonry
```

### Item detail page

```
<container> max-w-6xl, py-8 lg:py-12
  <grid cols-1 lg:cols-2 gap-10 lg:gap-16>
    [gallery — sticky on desktop]
    [details column]
      [eyebrow chip row: category + location + condition]
      [serif h1 title]
      [price (serif, terracotta)]
      [description section]
      [tags row]
      [comparison card]
      [divider]
      [CTA: pill + pill-outline]
  [related items section]
```

### Admin pages

```
<AdminShell>
  [sidebar: cream bg, rounded-xl nav items, terracotta tint for active]
  [main: p-4 lg:p-6]
    [page heading: <PageHeader>]
    [stat cards: rounded-2xl, shadow-soft, icon chip]
    [tables: rounded-2xl, shadow-soft wrapper]
```

---

## Dark Mode

All token values have dark mode overrides in `globals.css` under `.dark`. The general rules:

- Background shifts to `oklch(0.15 0.010 240)` — warm navy-charcoal, not pure black
- Primary terracotta gets lighter (`0.70` lightness) to remain readable on dark backgrounds
- Sage/amber/stone flip to darker backgrounds with lighter foreground text
- Shadows become stronger (higher opacity) since they're no longer warm-tinted — just dark
- Card stays noticeably lighter than background: `oklch(0.20)` vs `oklch(0.15)`

`pnpm test:stories` checks the contrast of every story in both themes. Don't fade text with `opacity`: it is the usual reason a contrast check fails. The semantic tokens handle most cases automatically, but watch out for hardcoded `oklch()` or `rgba()` values.

---

## What to Avoid

| Don't                                                     | Do instead                                                         |
| --------------------------------------------------------- | ------------------------------------------------------------------ |
| `rounded` or `rounded-sm` on cards/images                 | `rounded-2xl`, `rounded-3xl`                                       |
| `shadow-md`, `shadow-lg`                                  | `shadow-card`, `shadow-lift`                                       |
| `text-black`, `bg-white`                                  | `text-foreground`, `bg-card`                                       |
| `text-green-800 bg-green-100` (hardcoded status colors)   | `Badge variant="sage"`                                             |
| `text-amber-800 bg-amber-100`                             | `Badge variant="amber"`                                            |
| `h2 className="text-xl font-semibold"` alone              | `<SectionHeader title="..." />`                                    |
| Inline chip classes (`rounded-full border px-3 py-1 ...`) | `<Chip active={...}>`                                              |
| `<p>No items found.</p>`                                  | `<EmptyState title="..." />`                                       |
| `font-extrabold` with serif                               | `font-semibold` or `font-bold`                                     |
| `animate-bounce` on UI elements                           | Remove or use `transition-all`                                     |
| Tight padding (`p-2`, `p-3`) on card bodies               | `p-4` minimum                                                      |
| Raw `rgba()` shadow values                                | `var(--shadow-soft)` / `var(--shadow-card)` / `var(--shadow-lift)` |
| `border-2` with a color on image cells                    | `ring-1 ring-border/40` for subtle definition                      |

---

## File Locations

| What               | Where                               |
| ------------------ | ----------------------------------- |
| All CSS tokens     | `app/globals.css`                   |
| Font setup         | `app/fonts/index.ts`                |
| Badge              | `components/ui/badge.tsx`           |
| Button             | `components/ui/button.tsx`          |
| Chip toggle        | `components/ui/chip.tsx`            |
| Section header     | `components/ui/section-header.tsx`  |
| Seller page header | `components/page-header.tsx`        |
| Empty state        | `components/empty-state.tsx`        |
| Condition badge    | `components/condition-badge.tsx`    |
| Availability badge | `components/item-status-badge.tsx`  |
| Price display      | `components/price.tsx`              |
| Item card          | `features/catalog/item-card.tsx`    |
| Masonry grid       | `features/catalog/item-masonry.tsx` |
| Filter bar         | `features/catalog/filter-bar.tsx`   |
| Item gallery       | `features/catalog/item-gallery.tsx` |

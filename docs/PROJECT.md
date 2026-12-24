# Garage Sale App — Project Reference

**Project:** sell.erid.dev  
**Tech stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · shadcn/ui · Supabase

---

## Core Concepts

### Item

Represents a for-sale object.

| Field                 | Type          | Notes                                                                                    |
| --------------------- | ------------- | ---------------------------------------------------------------------------------------- |
| `id`                  | uuid          | PK                                                                                       |
| `name`                | text          | Required                                                                                 |
| `slug`                | text          | Unique, URL-safe                                                                         |
| `description`         | text          | Optional                                                                                 |
| `price`               | numeric(10,2) |                                                                                          |
| `currency`            | text          | `USD` or `CRC` only                                                                      |
| `quantity`            | int           | Default 1                                                                                |
| `condition`           | text          | See enum below                                                                           |
| `availability_status` | text          | `available` / `requested` / `sold` — derived and synced by trigger from `customer_items` |
| `category_id`         | uuid          | FK → categories                                                                          |
| `location_area`       | text          | e.g. "Garage", "Bedroom 2"                                                               |
| `comparison_url`      | text          | Link to similar item online                                                              |

**Condition values:** `new` · `like_new` · `excellent` · `good` · `fair` · `needs_repair`

`availability_status` is maintained automatically by the `customer_items_sync_availability` trigger: `sold` if any `customer_items` row is `sold`; `requested` if any row is `open`; otherwise `available`.

### Customers

Tracks buyers. Phone is the unique identifier.

| Field        | Type        | Notes                   |
| ------------ | ----------- | ----------------------- |
| `id`         | uuid        | PK                      |
| `name`       | text        | Required                |
| `phone`      | text        | Unique; format-checked  |
| `notes`      | text        | Optional free text      |
| `created_at` | timestamptz |                         |
| `updated_at` | timestamptz | Auto-updated by trigger |

### Customer Items

One row per customer-item lifecycle interaction. Replaces the old `item_requests` table.

| Field                | Type        | Notes                                      |
| -------------------- | ----------- | ------------------------------------------ |
| `id`                 | uuid        | PK                                         |
| `item_id`            | uuid        | FK → items (cascade delete)                |
| `customer_id`        | uuid        | FK → customers (restrict delete)           |
| `state`              | text        | `open` / `cancelled` / `sold` / `refunded` |
| `payment_status`     | text        | `unpaid` / `paid`                          |
| `fulfillment_status` | text        | `pending_pickup` / `delivered`             |
| `notes`              | text        | Optional per-request notes                 |
| `requested_at`       | timestamptz | Created time                               |
| `sold_at`            | timestamptz | Set when state → sold                      |
| `cancelled_at`       | timestamptz | Set when state → cancelled                 |
| `paid_at`            | timestamptz | Set when payment_status → paid             |
| `delivered_at`       | timestamptz | Set when fulfillment_status → delivered    |
| `refunded_at`        | timestamptz | Set when state → refunded                  |

A partial unique index (`customer_items_one_open_per_item_idx`) prevents more than one `open` row per item at a time.

Payment and delivery are tracked on the `customer_items` record (not on the item itself). An item can be sold-but-unpaid, or sold-paid-but-not-yet-delivered, all tracked with full timestamps.

### Item Images

| Field          | Notes                                             |
| -------------- | ------------------------------------------------- |
| `storage_path` | Path in the `item-images` Supabase Storage bucket |
| `sort_order`   | Display order; 0 = first                          |
| `is_primary`   | Used as card thumbnail                            |

### Lists / Boards

A list is a shareable Pinterest-style board.

| Field             | Notes                                                 |
| ----------------- | ----------------------------------------------------- |
| `slug`            | Used in public URLs: `/en/l/[slug]`                   |
| `is_public`       | When false, hidden from anon users                    |
| `show_sold_items` | Controls whether sold items render in the public view |

Items belong to lists via the `list_items` join table with `sort_order`.

### Categories

One per item. Seeded: Toys, Books, Baby/Kids, Home, Kitchen, Electronics, Clothes, Furniture, Misc.

### Tags

Many-to-many via `item_tags`. Seeded: Montessori, Toddler, Board Game, Wooden, Barely Used, Bundle, Kitchen, Decor.

---

## RLS Model

| Table            | Anon                               | Authenticated |
| ---------------- | ---------------------------------- | ------------- |
| `categories`     | SELECT                             | ALL           |
| `tags`           | SELECT                             | ALL           |
| `lists`          | SELECT where `is_public=true`      | ALL           |
| `list_items`     | SELECT where list is public        | ALL           |
| `items`          | SELECT if in a public list         | ALL           |
| `item_images`    | SELECT if item is in a public list | ALL           |
| `item_tags`      | SELECT if item is in a public list | ALL           |
| `customers`      | none                               | ALL           |
| `customer_items` | none                               | ALL           |

Every grant above is explicit — see the "New tables need explicit GRANTs" gotcha in
[AGENTS.md](../AGENTS.md); RLS alone doesn't expose a table to the Data API.

Admin model: **any authenticated Supabase user is admin** (no role table, no email allow-list).

---

## Storage

Bucket: `item-images` (public read, 10 MB max, images only), declared in
`supabase/config.toml` (`[storage.buckets.item-images]`).

- Upload path convention: `{item_id}/{filename}` or `{item_id}/{uuid}.jpg`
- Public URL: `{NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/item-images/{path}`

---

## i18n

- **Library:** next-intl 4.x
- **Routing:** locale-prefix always — `/en/...` and `/es/...`
- **Default locale:** `en`
- **Detection:** browser `Accept-Language` on first visit, persisted in `NEXT_LOCALE` cookie
- **Message files:** `messages/en.json`, `messages/es.json`
- **Namespaces:** `common`, `nav`, `home`, `item`, `cart`, `admin`

---

## URL Structure

| Route              | Description                                |
| ------------------ | ------------------------------------------ |
| `/en` or `/es`     | Locale-redirected landing (or list splash) |
| `/en/l/[listSlug]` | Public list/board page                     |
| `/en/i/[itemSlug]` | Item detail page                           |
| `/en/admin`        | Admin dashboard                            |
| `/en/admin/items`  | Item management                            |
| `/en/admin/lists`  | List management                            |
| `/api/health`      | Connectivity check                         |

---

## Cart & WhatsApp

The buyer opens a prefilled WhatsApp draft from an item or the list-scoped cart drawer. Both drafts currently contain item details only. The single-item page link and the seller’s cart snapshot link are planned. The seller records agreed reservations, payments and deliveries in the admin UI. See [chat requests](CHAT-REQUESTS.md) for the current behavior, planned review links and Telegram support, and missing E2E coverage.

---

## Currencies

Items support `USD` and `CRC` (Costa Rican Colón). The `currency` field is enforced at DB level via a CHECK constraint. Prices are stored as-is; no conversion is done automatically.

- **Price filters** in the public catalog treat USD and CRC independently. Separate min/max inputs exist for each currency; filtering on USD bounds leaves CRC items unrestricted (and vice versa). URL params: `minUsd`, `maxUsd`, `minCrc`, `maxCrc`.
- **Dashboard stats** bucket `inventoryValue`, `paidRevenue`, and `pendingRevenue` per currency (`stats.byCurrency.USD` / `stats.byCurrency.CRC`). Revenue cards display both values stacked.
- **Cart and WhatsApp** totals are already correctly grouped by currency.
- Default currency on new items and CSV import: `USD`.

---

## Environment Variables

See `.env.local.example` for the full list. Key variables:

| Variable                               | Notes                                     |
| -------------------------------------- | ----------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Project URL                               |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Safe for browser                          |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`        | Legacy key, used by Supabase CLI          |
| `SUPABASE_SERVICE_ROLE_KEY`            | Server-only, never expose to browser      |
| `NEXT_PUBLIC_SITE_URL`                 | Site origin for metadata and sitemap URLs |
| `WHATSAPP_PHONE`                       | Server-only demo seed contact number      |

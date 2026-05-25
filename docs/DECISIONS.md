# Architecture Decision Records

---

## ADR-001: i18n — next-intl with locale-prefixed routes

**Date:** 2026-05-12  
**Status:** Accepted

**Context:** The app needs English and Spanish. Friends will share links via WhatsApp; the URL should be readable and shareable.

**Decision:** Use `next-intl` 4.x with `localePrefix: 'always'`. Every URL has an explicit locale prefix (`/en/...`, `/es/...`). Browser `Accept-Language` detection redirects `/` to the appropriate locale on first visit. Locale is persisted via the `NEXT_LOCALE` cookie managed by next-intl's middleware.

**Consequences:**

- All shareable URLs are locale-specific. A WhatsApp share link includes the sender's locale (`/en/l/sale`).
- No bare `/l/[slug]` route exists — always prefixed.
- Adding new locales requires only a new messages file and updating `routing.ts`.

---

## ADR-002: Currencies — USD and CRC only

**Date:** 2026-05-12  
**Status:** Accepted

**Context:** Items are sold in Costa Rica; prices are quoted in either US Dollars or Costa Rican Colón.

**Decision:** The `items.currency` column accepts only `'USD'` or `'CRC'`, enforced by a DB-level CHECK constraint. No currency conversion is performed; prices are displayed as-is with the currency label.

**Consequences:**

- Adding a third currency requires a migration to update the CHECK constraint.
- No exchange rate logic needed in Phase 1–4.

---

## ADR-003: Admin model — any authenticated user is admin

**Date:** 2026-05-12  
**Status:** Accepted

**Context:** This is a private family garage sale. A single person manages items. Over-engineering a role system adds friction for no benefit.

**Decision:** Any user who successfully authenticates via Supabase Auth is treated as an admin. RLS uses `to authenticated` for all write operations. No `admins` table, no email allow-list in Phase 1.

**Consequences:**

- If the Supabase project is accidentally made public or OAuth is misconfigured, any user could become an admin.
- Mitigation: keep the Supabase project private; do not enable public OAuth sign-ups.
- Can be upgraded to email allow-list by adding a middleware check in Phase 4.

---

## ADR-004: Storage — public read bucket

**Date:** 2026-05-12  
**Status:** Accepted

**Context:** Item images need to be displayed on the public catalog without any authentication. Signed URLs would add complexity and latency.

**Decision:** The `item-images` Supabase Storage bucket is `public = true`. Images are served directly via the Supabase CDN at `https://...supabase.co/storage/v1/object/public/item-images/{path}`. Storage policies still restrict upload/delete to authenticated users.

**Consequences:**

- Anyone with a direct image URL can view it, even for items in private lists.
- Acceptable trade-off: garage sale images have minimal privacy sensitivity.
- File size limited to 10 MB; allowed types: jpeg, png, webp, gif.

---

## ADR-006: WhatsApp phone — per-list DB column, hidden via table-level SELECT revoke

**Date:** 2026-05-13  
**Status:** Accepted

**Context:** The garage sale catalog is public. If a WhatsApp phone number is stored in a `NEXT_PUBLIC_` env var or in a column accessible by anonymous PostgREST queries, it will:

- Appear in the compiled JS bundle
- Be indexed by search crawlers
- Be trivially scraped by anyone inspecting network traffic

**Decision:** Phone numbers are stored in `lists.whatsapp_phone` (not null, format validated). The `anon` and `authenticated` PostgreSQL roles have table-level SELECT revoked and then re-granted on every column _except_ `whatsapp_phone`. The `service_role` retains full access.

A server-side API route (`POST /api/whatsapp`) is the only path that reads the phone:

1. Client POSTs `{ listSlug, itemIds, locale }` — no phone involved.
2. Route handler uses `createAdminClient()` (service_role) to read the phone and validate items.
3. Route handler returns `{ url, unavailable[] }` — the `url` is a `wa.me/<phone>?text=...` string that only ever exists in the HTTP response body, never in a static page, bundle, or metadata.
4. Client opens `window.open(url)` — the phone lives only in memory at this point.

Additional hardening:

- `Cache-Control: no-store` and `X-Robots-Tag: noindex, nofollow` on the route response.
- `robots.txt` disallows `/api/`.
- `NEXT_PUBLIC_WHATSAPP_PHONE` env var replaced with server-only `WHATSAPP_PHONE` (seed fallback only).
- All catalog queries on `lists` use explicit column lists (`LIST_SAFE_COLUMNS`) and never include `whatsapp_phone`.

**Consequences:**

- One extra network round-trip when opening WhatsApp (typically < 100 ms).
- The phone cannot be obtained via the publishable API key or any static analysis tool.
- A per-list phone model supports multi-seller scenarios in the future without architecture changes.
- Adding `whatsapp_phone` to a list requires admin access (Phase 4 admin form).

---

## ADR-007: Admin image uploads — direct browser upload with client-side dimension probing

**Date:** 2026-05-12  
**Status:** Accepted

**Context:** Item images must be uploaded to the `item-images` Supabase Storage bucket. The `item_images` table requires `width` and `height` (NOT NULL, no defaults) for masonry layout. Two options: (a) direct browser upload to Storage, (b) server-side upload via a Next.js API route.

**Decision:** Direct browser upload via `supabase.storage.from("item-images").upload(...)` using the publishable key. The user's authenticated Supabase session is sufficient — Storage RLS already restricts writes to `authenticated` users. Image dimensions are probed client-side with `new Image(); img.naturalWidth / naturalHeight` after `img.decode()`.

**Consequences:**

- No Next.js function body size limit (10 MB bucket limit enforced by Storage directly).
- Upload speed is faster (no server hop).
- Dimension values are provided by the client browser; they match what the browser decoded, which is accurate for standard JPEG/PNG/WebP.
- File type and size validation is done both client-side (early UX feedback) and enforced by the Storage bucket policy (allowed MIME types, 10 MB limit).
- Storage path convention: `${itemId}/${randomUUID}.${ext}`, satisfying the bucket's folder-scoping requirement.

---

**Date:** 2026-05-12  
**Status:** Accepted

**Context:** Next.js 16 renamed `middleware.ts` to `proxy.ts` for the Edge middleware entry point.

**Decision:** Auth session refresh and next-intl locale routing run in `proxy.ts`. Both are chained: next-intl runs first (to get locale), then Supabase session refresh runs on every matched route.

**Consequences:**

- `middleware.ts` is no longer the correct filename for Next.js 16.
- The `config.matcher` is set to exclude static assets and API routes.

---

## ADR-008: Bilingual content via sidecar columns + `'simple'` tsvector

**Date:** 2026-05-12  
**Status:** Accepted

**Context:** The app targets buyers in both English and Spanish. Items need optional English names and descriptions; categories and tags need mandatory English names so filter labels are always translated.

**Decision:** Add `name_en text` and `description_en text` sidecar columns to `items` (optional), and `name_en text NOT NULL` to `categories` and `tags`. Existing Spanish names are backfilled into `name_en` for categories/tags so the NOT NULL constraint can be applied immediately.

Three models were considered:

1. **Sidecar columns** (chosen) — minimal schema change, mirrors existing code, no join overhead.
2. **JSONB columns** — flexible but requires updating every query, Zod schema, and UI render.
3. **Sidecar i18n tables** — most normalized, but requires new RLS policies and query joins everywhere.

The FTS index and `search_items` RPC are switched from `'english'` to `'simple'` text search configuration. `'english'` would stem Spanish words incorrectly (e.g. "vender" → "vend"), whereas `'simple'` stores the exact lowercased token, covering both languages without stemming artifacts.

Locale resolution is done at the render edge with a small `pickLocalized` helper in `lib/i18n/localized.ts`. Queries always return both `name` and `name_en`; the helper picks the right one. This keeps the data layer locale-agnostic.

**Consequences:**

- English-only searches (e.g. "lamp") match items with `name_en = "lamp"` even when the Spanish name is "lámpara".
- Weaker stemming on purely English content (e.g. "lamps" won't match "lamp"), which is acceptable for a small-catalog garage sale app.
- Adding a third locale would require another pair of sidecar columns (or a migration to JSONB/i18n tables).
- The admin item form now shows two optional EN fields; existing items continue to work with Spanish-only content.

---

## ADR-010: Schema migration workflow — Supabase CLI, no Atlas

**Date:** 2026-05-25  
**Status:** Accepted

**Context:** Every schema change needs a repeatable, auditable workflow. The question arose whether to adopt [Atlas](https://atlasgo.io/) for declarative schema management.

**Decision:** Continue with hand-authored Supabase CLI migrations. Do not adopt Atlas.

Rationale:
- The Supabase CLI already provides `db push`, `db pull`, and `db diff` — covering every scenario that Atlas would.
- The project is solo-operated with one remote environment. Atlas adds most value at multi-team, multi-environment scale.
- Atlas's declarative "desired-state" model conflicts with Supabase's RLS and RPC conventions, which require imperative SQL.

**Migration checklist** — follow this every time `supabase/migrations/` is touched:

1. **Write** the new file as `supabase/migrations/<NN>_<short_description>.sql` (increment `NN` by 1).
2. **Test locally** if a local stack is running: `supabase db reset` replays all migrations.
3. **Diff** against remote to confirm only the intended changes: `pnpm db:diff`.
4. **Push** to remote: `pnpm db:push`.
5. **Regenerate types** if any table/column/RPC signature changed: `pnpm db:types`.
6. **Update docs** — `docs/PROJECT.md` if the entity model changed; add a `PROGRESS.md` bullet; add/update an ADR here if the decision is non-obvious.

**Consequences:**

- Every schema change is a versioned, sequential SQL file checked into git.
- `pnpm db:diff` catches local-vs-remote drift before it becomes a problem.
- A pre-commit hook (`.git/hooks/pre-commit`) warns when migrations are staged but `docs/PROJECT.md` is not — a lightweight nudge to keep docs current.
- Adding Atlas later is always possible; the numbered migration format is compatible.

---

## ADR-009: Customer-centric sales tracking — single `customer_items` table

**Date:** 2026-05-25  
**Status:** Accepted

**Context:** The original `item_requests` table only captured a requester's name and phone with no lifecycle tracking. We needed: (1) first-class `customers` table; (2) payment and delivery tracked per-transaction, not per-item; (3) cancellation history preserved while returning the item to stock.

**Decision:**

- Drop `item_requests` and the `payment_status`/`fulfillment_status` columns on `items`.
- Add a `customers` table (phone-unique) and a `customer_items` join table.
- `customer_items` tracks the full lifecycle: `open → sold` or `open → cancelled`, plus `payment_status` and `fulfillment_status` with timestamps for each transition.
- `items.availability_status` remains as a fast-filter column but is now **derived** and kept in sync by a Postgres trigger (`sync_item_availability`) after every `customer_items` insert/update/delete.
- A partial unique index (`customer_items_one_open_per_item_idx where state='open'`) enforces at-most-one-open-request per item.
- New `request_item` Postgres RPC provides atomic upsert-customer + insert-record in one statement.
- "Needs follow-up" is defined as `state='open'` OR (`state='sold'` AND payment or delivery is still pending).

**Alternatives considered:**

- **Two separate tables** (requests + sales): rejected — adds complexity and makes history harder to query.
- **Status on items** (old approach): rejected — payment/delivery belong to the transaction, not the item; same item could be sold to different customers in sequence.

**Consequences:**

- `payment_status` / `fulfillment_status` are no longer on `items`; admin item form no longer sets them.
- CSV import no longer accepts payment/fulfillment columns — all imported items start as `available`.
- Dashboard revenue stats now derive from `customer_items` joined to `items`.
- Admin UI gains `/admin/customers`, `/admin/sales`, and a customer-picker in the request dialog.

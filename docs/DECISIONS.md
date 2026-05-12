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

## ADR-005: Next.js 16 proxy.ts instead of middleware.ts

**Date:** 2026-05-12  
**Status:** Accepted

**Context:** Next.js 16 renamed `middleware.ts` to `proxy.ts` for the Edge middleware entry point.

**Decision:** Auth session refresh and next-intl locale routing run in `proxy.ts`. Both are chained: next-intl runs first (to get locale), then Supabase session refresh runs on every matched route.

**Consequences:**
- `middleware.ts` is no longer the correct filename for Next.js 16.
- The `config.matcher` is set to exclude static assets and API routes.

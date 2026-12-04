<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## SOWESS BKK — Project Quick Map (Token-Efficient Reference)

> **Security Rule:** Never store passwords, API keys, tokens, secrets, or customer PII in this file.

### Core Constraints
- **Budget:** 0 THB (Cloudflare Workers Free + Cloudflare D1 Free + GitHub Actions). Never introduce paid services without explicit owner approval.
- **Deploy Safety:** `.github/workflows/deploy-preview.yml` is manual `workflow_dispatch` only. Never `git push` or deploy without explicit owner approval.
- **Language:** Default storefront & admin locale is Thai (`th`), bilingual with English (`en`). Display timestamps in Thailand `UTC+7` via `src/lib/bangkok-time.ts`.

### Critical Architecture Guardrails
- **Cloudflare D1 100-Param Limit:** Always batch `IN (...)` queries with `queryInChunks()` from `src/lib/db/adapter.ts`. Keep D1 migrations strictly idempotent (`CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`).
- **Admin i18n Client/Server Split:** `src/lib/admin-i18n.ts` imports `next/headers` (Server-only). Client Components MUST import pure helpers from `src/lib/admin-i18n-shared.ts`.
- **Storefront i18n Split:** Entry point is `src/lib/i18n.ts`. Edit Thai copy in `src/lib/i18n-th.ts`, English copy in `src/lib/i18n-en.ts`, and shared types in `src/lib/i18n-types.ts`.
- **Cloudflare Workers Middleware Rule:** Do NOT add `src/proxy.ts` (`@opennextjs/cloudflare` flags Next.js 16 Node middleware as experimental). Keep `src/app/layout.tsx` static and sync `<html lang>` via `src/components/HtmlLangSync.tsx`.
- **RBAC & Server Actions:** Every exported Server Action in `src/app/admin/actions.ts` must verify `requireAdminPermission(...)` (or auth/rate-limit guard). Use `timingSafeEqualString()` for secret comparisons.

### Targeted File Map (Avoid Full-Repo / Full-Docs Scans)
- `src/app/[locale]/` — Storefront (`/shop`, `/products/[slug]`, `/collections/[slug]`, `/cart`, `/checkout`, `/order/[ref]`, `/account`)
- `src/app/admin/` — Admin panel (Overview SQL KPIs, paginated `/orders`, `/products`, `/customers`, `/users`, `/settings`, `actions.ts`)
- `src/lib/db/` — `adapter.ts`, `catalogue.ts`, `orders.ts`, `payments.ts`, `customers.ts`, `schema-sql.ts`, `d1-sql-export.ts`
- `src/lib/auth/` — `admin-auth.ts`, `customer-auth.ts`, `rbac.ts`, `password.ts`
- `src/lib/validation/` — Zod schemas (`catalogue.ts`, `checkout.ts`, `customer.ts`, `settings.ts`)
- `src/lib/security/` — `rate-limit.ts`, `origin-guard.ts`
- `tests/` — Vitest suites (`pre-deploy-hardening.test.ts`, `customer-membership.test.ts`, `phase2–6.test.ts`)

### Verification Commands (Windows PowerShell)
Prepend Node to PATH first: `$env:PATH = "C:\Program Files\nodejs;" + $env:PATH`
- Typecheck: `npm.cmd run typecheck`
- Unit & security tests: `npm.cmd test`
- Production compile check: `npx.cmd next build --webpack`
- Local preview with seeded SQLite (when needed): `$env:USE_LOCAL_SQLITE="true"; npm.cmd run dev`

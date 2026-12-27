# Project: hr-rentals

> This file is the source of truth for what this project is and how code here should be written.
> Agents: read this before writing any code in this repo. Keep it updated when the stack changes.
> (Adopted from existing codebase — every Conventions line below was observed in code.)

## Stack
- Language: TypeScript (Svelte 5 with runes mode forced project-wide — vite.config.ts)
- Runtime: Node.js (version not pinned — no .nvmrc/.tool-versions found)
- Package manager: Yarn (yarn.lock present; scripts are npm-style `npm run …`)
- Project type: SvelteKit 3 web app (adapter-auto)
- Framework: SvelteKit 3 + Svelte 5 (runes), shadcn-svelte + bits-ui UI kit, Tailwind CSS 4
- Database: PostgreSQL 19 (docker compose, host port 5433) via Drizzle ORM + postgres-js

## Quality tooling
- Linter: ESLint (eslint.config.js, type-checked + prettier config) — `yarn lint`
- Formatter: Prettier (prettier.config.js: tabs, single quotes, no trailing commas,
  printWidth 100, tailwind class sorting) — `yarn format`
- Type check: svelte-check (tsconfig.json) — `yarn check`
- Tests: Playwright E2E only (playwright.config.ts, `**/*.e2e.{ts,js}`) — `yarn test`.
  No unit-test framework (approved: stay E2E-only). No CI.

## Conventions
- Path alias `#lib/*` for all internal imports, with explicit `.js`/`.ts` extensions — src/routes/+page.server.ts:4
- Server logic lives in `+page.server.ts` actions + `src/lib/server/queries/*.ts` (Drizzle);
  pages never import `db` directly — src/lib/server/queries/vehicle.ts
- Validation: valibot schemas in `src/lib/validations/*.validate.ts`; actions use
  `decode-formdata` + `safeParse`, returning `fail(422, { message, issues })` — src/routes/+page.server.ts:29-35
- DB enums mirror TS enums in `src/lib/const/enum.ts`, registered as pgEnum in schema files — src/lib/server/db/vehicles.schema.ts:13
- All tables share `timestamps` (created_at/updated_at) from db/commom.ts — src/lib/server/db/vehicles.schema.ts:52
- UI: Svelte 5 runes ($props/$derived/$state), components in `src/lib/components/<domain>/`,
  data down / callbacks up (onInspect etc.), mutations via fetch + invalidateAll + toast — src/routes/+page.svelte:56-71
- Icons: phosphor-svelte; i18n: paraglide (en/es in messages/) — src/lib/components/fleet/VehicleTable.svelte:4
- Env vars declared in src/env.ts via defineEnvVars; server-only secrets via `$app/env/private` — src/lib/server/db/index.ts:4

## Layout
- src/routes/ — pages; `+page.server.ts` = load + actions; `/calendar` is the business-overview calendar
  (month/week views over the same booking data as `/bookings`, plus blocked dates)
- src/lib/components/ui/ — shadcn-svelte primitives (button, sheet, table, dialog, toast…)
- src/lib/components/bookings/ — list view: BookingTable, BookingDrawer, BookingModal, status badge
- src/lib/components/calendar/ — CalendarMonth (month view), BookingTimeline (week view), BlockedDateModal
- src/lib/components/fleet/ — Fleet feature components (table, grid, drawer, modal, badges)
- src/lib/components/layout/ — AppHeader, AppSidebar, ModulePlaceholder
- src/lib/server/ — db/ (schema, queries, auth), auth.ts (better-auth)
- src/lib/const/ — enums, formatters, feature filters
- src/lib/validations/ — valibot schemas
- src/lib/hooks/ — Svelte state holders (ui, toast, theme, mobile)
- drizzle/ — generated SQL migrations; messages/ — paraglide locales
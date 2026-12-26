# Bookings Module — Design Plan — for whoever builds `/bookings` next

This is a brainstormed, opinionated design for the Bookings module of this rental system. It covers the data model, the lifecycle a booking goes through, the screens and flows, and how Bookings connects to the Fleet and Customers modules that already exist (or are stubbed) in this app. **Nothing here is implemented yet** — `/bookings` is currently a `ModulePlaceholder` (`src/routes/bookings/+page.svelte`). Every "existing" claim below is grounded in real code; everything else is a proposal, marked as such.

## Scope & grounding

What already exists and shapes this design:

| Fact | Evidence |
|---|---|
| Vehicles table with `status` (`available/rented/maintenance/inactive`), `dailyRate`, `plateNumber` | `src/lib/server/db/vehicles.schema.ts` |
| `VehicleStatus` / `VehicleCategory` enums shared with the UI | `src/lib/const/enum.ts` |
| Bookings route is a placeholder; Customers & Maintenance are placeholders too | `src/routes/bookings/+page.svelte`, `src/routes/customers/+page.svelte` |
| Sidebar already promises Bookings, Customers, Maintenance modules | `src/lib/components/layout/AppSidebar.svelte:35-38` |
| Auth: better-auth (`user` table exists) | `src/lib/server/db/auth.schema.ts` |
| UI kit: shadcn-svelte / bits-ui (Sheet, Table, Dialog, Toast all present) | `src/lib/components/ui/*` |
| i18n via paraglide (`en`, `es`) | `messages/`, `src/lib/paraglide/` |

## Design decisions (approved by owner, 2026-12)

1. **Multi-vehicle bookings via `parent_id` grouping — included in v1.** Each booking still references exactly one vehicle (matching the single-vehicle `status` field and keeping availability math simple), but bookings created together for one customer/event share a `parent_id` (UUID, nullable; `NULL` = standalone booking). "Book 3 vans" = 3 child bookings in one transaction, all sharing a group ID, cancelled/completed as a unit.
2. **Bookings own the vehicle status transition.** When a booking is picked up, the vehicle flips `available → rented`; on return, `rented → available` (or `→ maintenance`). This keeps one source of truth and avoids drift.
3. **Payment handling: record-only.** `total_amount` is a recorded figure; no payment provider in v1. Slots in later at the `pending → confirmed` transition.
4. **Date granularity: whole days.** `start_date`/`end_date` are `date`, not timestamps — no timezone math, no intra-day rentals in v1.
5. **Maintenance conflict: block.** A vehicle cannot be set to `maintenance` (or moved out of `available`) while an overlapping future `pending`/`confirmed`/`picked_up` booking exists — the status change is rejected with a warning naming the conflicting booking.
6. **Testing: Playwright E2E only** (matches repo tooling; no unit framework added).

## Data model (proposal)

Two new tables — `customers` and `bookings` — plus a relation from bookings to the existing `vehicles` and better-auth `user` (the staff member who created it).

```mermaid
erDiagram
    customers ||--o{ bookings : "makes"
    vehicles ||--o{ bookings : "assigned to"
    users ||--o{ bookings : "created by"

    customers {
        uuid id PK
        varchar name
        varchar email "unique"
        varchar phone
        text notes
    }
    bookings {
        uuid id PK
        uuid parent_id FK "nullable: groups multi-vehicle bookings"
        uuid customer_id FK
        uuid vehicle_id FK
        uuid created_by FK "staff user"
        date start_date
        date end_date
        booking_status status
        integer daily_rate_snapshot "price at booking time"
        integer total_amount
        text notes
    }
    vehicles {
        uuid id PK
        varchar plate_number UK
        vehicle_status status
        integer daily_rate
    }
```

*Proposed ER diagram: Bookings is the join between a customer and a vehicle over a date range; `parent_id` groups multi-vehicle bookings; `daily_rate_snapshot` freezes pricing so later rate changes don't rewrite history.*

Notes on the proposal:

- **`booking_status` enum** (new pg enum in `src/lib/const/enum.ts`, mirroring the existing pattern): `pending → confirmed → picked_up → completed`, with `cancelled` and `no_show` as terminal branches. (Alternative considered: drop `pending/confirmed` and start at `picked_up` — simpler, but loses the "reserved for next week" use case, which is the whole point of a rental system.)
- **Multi-vehicle groups**: children of a group share customer, dates, and lifecycle — pickup/return/cancel act on the whole group in one transaction. The group is created atomically (single transaction), so a partial group can't exist. A booking with `parent_id IS NULL` is a standalone booking and behaves identically.
- **Rate snapshot**: copy `vehicles.dailyRate` into the booking at creation. Vehicles' `dailyRate` is `notNull` today (`vehicles.schema.ts`), so the copy is always safe.
- **Customers table** is a prerequisite — the Customers module is a placeholder today, so Bookings ships with a minimal customers table + a "create customer inline" flow in the booking form.

## Booking lifecycle (state machine)

```mermaid
stateDiagram-v2
    [*] --> pending : staff creates booking
    pending --> confirmed : confirm / payment held
    pending --> cancelled : customer cancels
    confirmed --> picked_up : vehicle handed over
    confirmed --> cancelled : cancel (before pickup)
    confirmed --> no_show : pickup date passed
    picked_up --> completed : vehicle returned
    cancelled --> [*]
    completed --> [*]
    no_show --> [*]
```

*The booking lifecycle: two reservations states, one active state, three terminal states. Only `picked_up` blocks the vehicle's availability window in the UI.*

Rules that make this safe:

- `confirmed` + `picked_up` bookings both occupy the vehicle's date range (a confirmed booking is a promise; overlapping it would double-book).
- Cancelling a `picked_up` booking is not allowed — that's a correction, handled by completing it and editing, or (later) a formal amendment.

## Availability check — the core query

Before a booking can be `confirmed`, we must prove the vehicle is free for `[start_date, end_date]`. This is the one query that must be right:

```
-- overlap semantics: two ranges overlap iff a.start < b.end AND b.start < a.end
SELECT 1 FROM bookings b
WHERE b.vehicle_id = :vehicleId
  AND b.status IN ('pending', 'confirmed', 'picked_up')
  AND b.start_date < :endDate
  AND :startDate < b.end_date
```

If a row comes back → the range is taken. This lives in a server query module alongside the existing `src/lib/server/queries/vehicle.ts`, and the validation pattern follows `src/lib/validations/vehicle.validate.ts` (valibot is already a dependency).

## Create-booking flow

```mermaid
sequenceDiagram
    actor Staff
    participant Page as /bookings/+page.server.ts
    participant Val as valibot validation
    participant Q as db query layer
    participant DB as PostgreSQL

    Staff->>Page: submit form (customer, vehicle, dates)
    Page->>Val: validate booking form
    Val-->>Page: parsed input
    Page->>Q: getAvailability(vehicleId, start, end)
    Q->>DB: SELECT vehicles + overlap check on bookings
    DB-->>Q: free / conflicting ranges
    alt vehicle free
        Page->>Q: createBooking + set vehicle status
        Q->>DB: INSERT booking (status=confirmed)
        DB-->>Staff: toast "Booking created", row appears in list
    else conflict
        Page-->>Staff: form error + suggested free ranges
    end
```

*Happy path is three steps for staff: pick customer → pick vehicle + dates → confirm. The availability check is the only server-side gate; conflicts return suggestions, not dead ends.*

Form UX proposal (reuses existing kit — Sheet, Table, Toast, Dialog are all in `src/lib/components/ui/`):

1. **Booking list** (the `/bookings` page): dense table like `VehicleTable`, with status badges (reuse the `StatusBadge` pattern from `src/lib/components/fleet/StatusBadge.svelte`), filters by status/date range, and a "New booking" button.
2. **New booking** — a Sheet (right-side drawer, same as `VehicleDrawer`) with three sections: customer (existing or inline-create), vehicle picker filtered to `available` vehicles, date range pickers with a live availability indicator.
3. **Booking detail** — drawer showing the customer, vehicle, dates, rate breakdown, and lifecycle actions (Confirm / Pick up / Return / Cancel) as buttons appropriate to the current state.

## Operations: pickup & return

The daily-use actions, and their side effects on Fleet:

| Action | Booking change | Vehicle change | When |
|---|---|---|---|
| Confirm | `pending → confirmed` | none | at booking time or later |
| Pick up | `confirmed → picked_up` | `available → rented` | handover at counter |
| Return | `picked_up → completed` | `rented → available` (or `→ maintenance` if flagged) | vehicle back |
| Cancel | `* → cancelled` (if not picked up) | none | any pre-pickup state |
| No-show | `confirmed → no_show` | none | automated or manual after start date |

This is also what makes the Fleet KPI strip honest: `countFleetStatuses` (`src/lib/const/fleet.ts`) already counts `rented` — once bookings drive that status, the dashboard number means something.

## Views we recommend, in build order

1. **Table view** (list + filters + detail drawer) — the minimum useful module; mirrors the Fleet module's proven layout.
2. **Calendar / timeline view** — a Gantt-style grid: vehicles as rows, days as columns, booking bars colored by status. This is the view rental staff actually live in, and it's where double-booking becomes visible at a glance. Build it second; it needs the same queries as view 1.
3. **Dashboard integration** — "Bookings today: N pickups / M returns" widget on the home page (`src/routes/+page.svelte`).

## Pitfalls / known limitations of this plan

- **No payment processing** (approved): `total_amount` is a recorded figure, not a charge. Adding Stripe etc. later slots in at the `pending → confirmed` transition.
- **No recurring bookings / one-way rentals** (pickup and drop-off at different locations) — deliberately out of scope for v1.
- **Day granularity** (approved): booking dates are `date`, not timestamps — sidesteps TZ math for the overlap check but means no intra-day rentals in v1.
- **Concurrency**: two staff confirming the same vehicle at the same instant could both pass the availability check. v1 accepts this (small team); the fix is a DB exclusion constraint or a transaction with `SELECT ... FOR UPDATE` — noted as a follow-up, not built.
- **Maintenance conflict** (approved: block): setting a vehicle to `maintenance` while an overlapping future booking exists is rejected with a warning naming the booking. The reverse (a `picked_up` booking whose vehicle is dragged to `maintenance` mid-rental) is allowed and auto-returns the vehicle to `available`/`maintenance` on completion.

## Related

- Existing vehicle model: `src/lib/server/db/vehicles.schema.ts`
- Existing enum pattern to extend: `src/lib/const/enum.ts`
- Existing query/validation patterns: `src/lib/server/queries/vehicle.ts`, `src/lib/validations/vehicle.validate.ts`
- Existing UI to reuse: `src/lib/components/fleet/` (table, drawer, badge, modal), `src/lib/components/ui/` (sheet, dialog, toast, table)
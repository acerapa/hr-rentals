# Maintenance Module — Design Plan — for whoever builds `/maintenance` next

This is a brainstormed, opinionated design for the Maintenance module of this rental system — the third operations module after Fleet and Bookings. It covers the data model, the lifecycle a maintenance record goes through, how maintenance interacts with bookings and vehicle status, and the screens involved. **Nothing here is implemented yet** — `/maintenance` is currently a `ModulePlaceholder` (`src/routes/maintenance/+page.svelte`), and the Vehicle drawer's "Maintenance & Docs" tab is an empty placeholder (`src/lib/components/fleet/VehicleDrawer.svelte:31`). Every "existing" claim below cites real code; everything else is a proposal, marked as such.

## Scope & grounding

What already exists and shapes this design:

| Fact | Evidence |
|---|---|
| `VehicleStatus.MAINTENANCE` exists and the Fleet KPI strip counts it | `src/lib/const/enum.ts`, `src/lib/const/fleet.ts:9,17` |
| Fleet `setStatus` **blocks** `→ maintenance` while a vehicle has active bookings (approved Bookings decision #5) | `src/routes/+page.server.ts:82` |
| A vehicle dragged to maintenance **mid-rental stays there**; booking completion only flips `rented → available` | `src/lib/server/queries/booking.ts:195` |
| Vehicles carry an `odometer` (integer, default 0) — natural input for service records | `src/lib/server/db/vehicles.schema.ts:51` |
| Vehicle drawer already reserves a "Maintenance & Docs" tab (empty) | `src/lib/components/fleet/VehicleDrawer.svelte:26,31` |
| Sidebar already promises the Maintenance module | `src/lib/components/layout/AppSidebar.svelte:38` |
| Established module pattern: table + drawer + modal + guarded actions, valibot → queries → Drizzle | Fleet & Bookings & Customers modules |

Design decisions proposed up front (each with the alternative considered):

1. **A maintenance record owns the vehicle's `maintenance` status.** Starting a record (`scheduled → in_progress`) flips the vehicle to `MAINTENANCE`; completing or cancelling it releases the vehicle — to `AVAILABLE`, or back to `RENTED` if a `picked_up` booking is still active (the vehicle is with the customer; the existing booking-completion rule then releases it). Alternative: staff set vehicle status by hand in Fleet — rejected, same drift problem Bookings decision #2 solved.
2. **An in-progress record blocks new bookings over its date range.** The Bookings overlap check (`findConflictingBookings`, `src/lib/server/queries/booking.ts`) only looks at bookings today; a vehicle under repair could still be booked for tomorrow. Proposal: the availability check also treats `in_progress` maintenance windows as occupied — from `scheduled_date` until `completed_date`, or indefinitely while the record is still open (the vehicle is in the shop, ETA unknown). Alternative: ignore maintenance in availability and trust staff — rejected, it's the double-booking bug all over again.
3. **The Fleet guard stays, but the maintenance module gets its own path.** `setStatus → maintenance` in Fleet keeps blocking on active bookings (`+page.server.ts:82`). Inside the module, starting a record runs the *same* guard and shows the blocking message — one rule, enforced at both entry points via a shared query.
4. **Costs are recorded, not charged.** `cost` is an integer pesos amount (nullable — a scheduled inspection may have no cost yet), same philosophy as Bookings decision #3 (`total_amount` is record-only). No payment provider.
5. **No recurring/reminder-based scheduling in v1.** "Service every 5,000 km" is a v2 feature (needs a schedule engine). v1 records work that is known now. Alternative considered and deferred — say so explicitly if you want it in v1.
6. **Odometer snapshot on completion.** Completing a record writes its `odometer_at_service` into `vehicles.odometer` (only if higher — a typo'd lower value must not rewind the odometer). This makes the Fleet odometer field meaningful without a separate feature.

## Data model (proposal)

One new table — `maintenance_records` — plus a relation to the existing `vehicles` and better-auth `user` (staff who logged it).

```mermaid
erDiagram
    vehicles ||--o{ maintenance_records : " serviced by"
    users ||--o{ maintenance_records : "logged by"

    maintenance_records {
        uuid id PK
        uuid vehicle_id FK
        uuid created_by FK "staff user"
        maintenance_type type "service | repair | inspection | bodywork"
        maintenance_status status
        date scheduled_date "when the work is/was planned"
        date completed_date "nullable until done"
        integer odometer_at_service "nullable until done"
        integer cost "nullable pesos, record-only"
        varchar vendor "shop / mechanic name"
        text notes
    }
    vehicles {
        uuid id PK
        varchar plate_number UK
        vehicle_status status
        integer odometer
    }
```

*Proposed ER diagram: one vehicle has many maintenance records; `odometer_at_service` and `cost` are captured at completion, `vendor`/`notes` describe the work.*

Notes on the proposal:

- **`maintenance_type` enum** (new pg enum in `src/lib/const/enum.ts`, mirroring the existing pattern): `service`, `repair`, `inspection`, `bodywork`. Small and fixed — a free-text type would make filtering and stats useless. (Alternative: single "maintenance" type + free-text notes — rejected, the Fleet drawer's history needs to distinguish routine service from repairs.)
- **`maintenance_status` enum**: `scheduled → in_progress → completed`, with `cancelled` as a terminal branch.
- **`scheduled_date` is required, `completed_date`/`odometer_at_service`/`cost` are nullable** — a record is created when the work is *known*, not when it's done. Walk-in repairs can be created with today's date and completed immediately.
- **No `parent_id` grouping** (unlike Bookings): one record = one work item on one vehicle. A multi-item job is several records.

## Maintenance lifecycle (state machine)

```mermaid
stateDiagram-v2
    [*] --> scheduled : staff logs upcoming work
    scheduled --> in_progress : work starts (vehicle → MAINTENANCE)
    scheduled --> cancelled : plan changed
    in_progress --> completed : work done (odometer + cost captured)
    in_progress --> cancelled : job abandoned
    completed --> [*]
    cancelled --> [*]
```

*The record lifecycle: two active states, one terminal-done, one terminal-cancelled. Only `in_progress` occupies the vehicle.*

Rules that make this safe:

- `in_progress` records occupy the vehicle for booking availability (decision #2) — from `scheduled_date` until `completed_date`, or until the record is completed/cancelled if still open.
- Starting work (`→ in_progress`) runs the shared guard: blocked while the vehicle has `pending`/`confirmed` bookings. A vehicle **mid-rental** (`picked_up`) may enter maintenance — it can't be booked again until returned anyway (mid-rental rule, `booking.ts:195`).
- Completing (`→ completed`) requires `completed_date`; captures `odometer_at_service` (validated ≥ current `vehicles.odometer`, decision #6) and optional `cost`. Releases the vehicle (decision #1).
- Cancelling releases the vehicle the same way when the record was `in_progress`; a `scheduled` record has no vehicle side effects.

## Start-work flow — the integration point

```mermaid
sequenceDiagram
    actor Staff
    participant Page as /maintenance/+page.server.ts
    participant Guard as shared booking guard
    participant Q as db query layer
    participant DB as PostgreSQL

    Staff->>Page: "Start work" on a scheduled record
    Page->>Guard: vehicleHasActiveBookings(vehicleId)
    alt bookings exist (and vehicle not mid-rental)
        Guard-->>Page: blocking bookings
        Page-->>Staff: toast "Vehicle has N active booking(s)…"
    else clear (or mid-rental)
        Page->>Q: startMaintenanceRecord(id)
        Q->>DB: transaction: record → in_progress, vehicle → MAINTENANCE
        DB-->>Staff: toast "Work started", Fleet KPI updates
    end
```

*Happy path is one click. The only server-side gate is the shared booking guard — the same rule the Fleet drawer enforces, so the two entry points can't disagree.*

## Views we recommend, in build order

1. **Records list** (the `/maintenance` page): dense table like `BookingTable`/`CustomerTable` — vehicle (name + plate), type, status badge, scheduled date, odometer, cost — with status filter pills and a "Log Maintenance" button. Mirrors the proven module layout.
2. **Record drawer**: vehicle info, type, dates, odometer, cost, vendor, notes, created-by; lifecycle actions per state (Start work / Complete / Cancel) — same drawer pattern as `BookingDrawer`.
3. **Log-maintenance modal**: vehicle picker, type, scheduled date, vendor, notes — same modal pattern as `BookingModal` (remount-per-open, valibot-validated).
4. **Wire the Vehicle drawer's "Maintenance & Docs" tab** (`VehicleDrawer.svelte:31`): show that vehicle's records (history + docs placeholders stay). This closes the loop between Fleet and Maintenance — staff inspecting a vehicle see its service history without leaving the drawer.
5. **KPI strip** (optional, mirrors `FleetKpiStrip`): vehicles in maintenance · open records · cost this month.

## Pitfalls / known limitations of this plan

- **No parts/inventory tracking.** A repair may need parts; v1 records cost as one number. Real inventory is a much larger feature — deliberately out.
- **No recurring schedules / reminders** (decision #5). "Due for service in 500 km" needs a schedule engine — v2.
- **Open-ended `in_progress` records** occupy the vehicle indefinitely until completed or cancelled. The list should sort open records first so they can't be forgotten; a "due date" nudge is a v2 idea.
- **Cost has no currency field** — it's pesos, matching `dailyRate`/`totalAmount` (`formatPeso`, `src/lib/const/format.ts`). Multi-currency is out of scope.
- **The odometer-rewind guard (decision #6) is write-once-per-record**: re-completing isn't possible (completed is terminal), so the guard only protects against typos at completion time.
- **Concurrency**: same accepted limitation as Bookings — two staff starting work on the same vehicle simultaneously. The transaction + status-conditional update (`where status = AVAILABLE`, the pattern already used in `pickUpBooking`) makes the worse outcome (divergent statuses) impossible; the benign outcome (one start wins) is acceptable.

## Design decisions (approved by owner)

1. **Only `in_progress` records block bookings** — planned/scheduled work doesn't restrict the vehicle until work starts. (The Fleet guard still prevents *starting* work over future bookings.)
2. **Type set confirmed**: `service / repair / inspection / bodywork`.
3. **Staff-only logging** — no driver issue-report flow (v2 candidate).
4. **Cost is drawer-only** — the records list stays operational; money details open per record.

## Related

- Existing vehicle model + odometer: `src/lib/server/db/vehicles.schema.ts`
- Existing enum pattern to extend: `src/lib/const/enum.ts`
- Booking guard to share: `src/routes/+page.server.ts:82`, `src/lib/server/queries/booking.ts:43`
- Mid-rental maintenance rule: `src/lib/server/queries/booking.ts:195`
- Module UI patterns to reuse: `src/lib/components/bookings/` (table, drawer, modal), `src/lib/components/customers/`
- The Bookings design doc this one mirrors: `docs/bookings-design.md`
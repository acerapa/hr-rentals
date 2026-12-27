<script lang="ts">
	import {
		ACTIVE_BOOKING_STATUSES,
		BOOKING_STATUS_CHIP_STYLES,
		bookingDaySpan,
		dayOf,
		toISODate,
		todayISO
	} from '#lib/const/booking.ts';
	import type { BookingWithRelations } from '#lib/const/booking.ts';
	import { MAINTENANCE_CHIP_STYLE } from '#lib/const/maintenance.ts';
	import type { MaintenanceWithVehicle } from '#lib/const/maintenance.ts';
	import { MaintenanceStatus } from '#lib/const/enum.ts';
	import {
		bookingEventLabel,
		formatDateTime,
		formatDate,
		maintenanceEventLabel,
		toLabel
	} from '#lib/const/format.ts';
	import type { BlockedDateRow } from '#lib/server/db/blocked-dates.schema.ts';
	import { cn } from '#lib/utils.ts';
	import CaretLeftIcon from 'phosphor-svelte/lib/CaretLeftIcon';
	import CaretRightIcon from 'phosphor-svelte/lib/CaretRightIcon';

	type BlockedDateWithVehicle = BlockedDateRow & { vehicle: { name: string } | null };

	const MAX_CHIPS_PER_DAY = 3;
	const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

	let {
		bookings,
		blockedDates,
		maintenance,
		onInspect,
		onInspectMaintenance,
		onDateClick
	}: {
		bookings: BookingWithRelations[];
		blockedDates: BlockedDateWithVehicle[];
		maintenance: MaintenanceWithVehicle[];
		onInspect: (id: string) => void;
		onInspectMaintenance: (id: string) => void;
		onDateClick: (isoDate: string) => void;
	} = $props();

	const todayIso = todayISO();

	// The visible month is tracked as the ISO date of its first day.
	let monthAnchor = $state(`${todayIso.slice(0, 7)}-01`);

	const monthLabel = $derived(
		new Date(`${monthAnchor}T00:00:00`).toLocaleDateString('en-PH', {
			month: 'long',
			year: 'numeric'
		})
	);

	type DayCell = { iso: string; dayNumber: number } | null;

	const cells = $derived.by<DayCell[]>(() => {
		const anchor = new Date(`${monthAnchor}T00:00:00`);
		const year = anchor.getFullYear();
		const month = anchor.getMonth();
		const daysInMonth = new Date(year, month + 1, 0).getDate();
		const leadingBlanks = new Date(year, month, 1).getDay();
		const totalCells = Math.ceil((leadingBlanks + daysInMonth) / 7) * 7;
		return Array.from({ length: totalCells }, (_, index) => {
			const dayNumber = index - leadingBlanks + 1;
			if (dayNumber < 1 || dayNumber > daysInMonth) return null;
			return { iso: toISODate(new Date(year, month, dayNumber)), dayNumber };
		});
	});

	// The month grid stays day-granular: a booking shows on every day its
	// [startAt, endAt) interval touches (bookingDaySpan). Exact times live in
	// the chip titles.
	function bookingsOn(iso: string): BookingWithRelations[] {
		return bookings.filter((booking) => {
			const span = bookingDaySpan(booking.startAt, booking.endAt);
			return span.from <= iso && iso < span.until;
		});
	}

	function returnsOn(iso: string): BookingWithRelations[] {
		return bookings.filter(
			(booking) => dayOf(booking.endAt) === iso && ACTIVE_BOOKING_STATUSES.includes(booking.status)
		);
	}

	function blockedOn(iso: string): BlockedDateWithVehicle[] {
		return blockedDates.filter((block) => block.startDate <= iso && iso < block.endDate);
	}

	// Scheduled work occupies its scheduled day; in-progress work occupies
	// [scheduled, completed) — open records keep occupying until completed.
	function maintenanceOn(iso: string): MaintenanceWithVehicle[] {
		return maintenance.filter((record) => {
			if (record.status === MaintenanceStatus.SCHEDULED) return record.scheduledDate === iso;
			return (
				record.scheduledDate <= iso && (record.completedDate === null || iso < record.completedDate)
			);
		});
	}

	function maintenanceChipTitle(record: MaintenanceWithVehicle): string {
		const range = record.completedDate
			? `${formatDate(record.scheduledDate)} → ${formatDate(record.completedDate)}`
			: `since ${formatDate(record.scheduledDate)} (open)`;
		return `${toLabel(record.type)} · ${toLabel(record.status)} · ${range} · ${record.vehicle?.name ?? ''}`;
	}

	// Each category renders at most MAX_CHIPS_PER_DAY chips; report only what
	// is actually hidden, so a mixed day never claims a phantom "+1 more".
	function hiddenChipCount(iso: string): number {
		const total =
			bookingsOn(iso).length +
			blockedOn(iso).length +
			returnsOn(iso).length +
			maintenanceOn(iso).length;
		const rendered =
			Math.min(MAX_CHIPS_PER_DAY, bookingsOn(iso).length) +
			Math.min(MAX_CHIPS_PER_DAY, blockedOn(iso).length) +
			Math.min(MAX_CHIPS_PER_DAY, returnsOn(iso).length) +
			Math.min(MAX_CHIPS_PER_DAY, maintenanceOn(iso).length);
		return Math.max(0, total - rendered);
	}

	function chipLabel(booking: BookingWithRelations, prefix: string): string {
		return `${prefix} ${booking.customer?.name ?? 'Booking'} · ${booking.vehicle?.name ?? ''} · ${formatDateTime(booking.startAt)} → ${formatDateTime(booking.endAt)}`;
	}

	function shiftMonth(delta: number) {
		const [year, month] = monthAnchor.split('-').map(Number);
		monthAnchor = toISODate(new Date(year, month - 1 + delta, 1));
	}

	function goToday() {
		monthAnchor = `${todayIso.slice(0, 7)}-01`;
	}

	// Past days can't start a new booking (the server refuses them too);
	// their chips stay clickable for viewing.
	function isBookableDay(iso: string): boolean {
		return iso >= todayIso;
	}
</script>

<div class="overflow-hidden rounded-md border bg-card">
	<div class="flex items-center justify-between gap-2 border-b px-3 py-2">
		<div class="flex items-center gap-1">
			<button
				type="button"
				class="flex h-7 w-7 items-center justify-center rounded-sm border bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
				aria-label="Previous month"
				onclick={() => shiftMonth(-1)}
			>
				<CaretLeftIcon class="h-3.5 w-3.5" />
			</button>
			<button
				type="button"
				class="h-7 rounded-sm border bg-background px-2.5 text-[11px] font-medium text-foreground hover:bg-accent"
				onclick={goToday}
			>
				Today
			</button>
			<button
				type="button"
				class="flex h-7 w-7 items-center justify-center rounded-sm border bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
				aria-label="Next month"
				onclick={() => shiftMonth(1)}
			>
				<CaretRightIcon class="h-3.5 w-3.5" />
			</button>
		</div>
		<p class="text-[11px] font-medium text-foreground">{monthLabel}</p>
	</div>

	<div class="grid grid-cols-7 border-b bg-muted/60">
		{#each WEEKDAYS as weekday (weekday)}
			<div
				class="px-1 py-1 text-center text-[9px] font-medium text-muted-foreground uppercase sm:text-[10px]"
			>
				{weekday}
			</div>
		{/each}
	</div>

	<div class="grid grid-cols-7">
		{#each cells as cell, index (index)}
			<div
				class={cn(
					'min-h-[72px] space-y-0.5 border-t border-l p-1 align-top sm:min-h-24',
					cell && isBookableDay(cell.iso) && 'cursor-pointer transition-colors hover:bg-accent/40',
					(index + 1) % 7 === 0 && 'border-r',
					index < 7 && 'border-t-0',
					cell?.iso === todayIso && 'bg-primary/10 hover:bg-primary/10'
				)}
				onclick={cell && isBookableDay(cell.iso) ? () => onDateClick(cell.iso) : undefined}
				role={cell && isBookableDay(cell.iso) ? 'button' : undefined}
				aria-label={cell && isBookableDay(cell.iso) ? `New booking on ${cell.iso}` : undefined}
			>
				{#if cell}
					<p
						class={cn(
							'text-[10px] font-medium tabular-nums',
							cell.iso === todayIso ? 'text-primary' : 'text-muted-foreground'
						)}
					>
						{cell.dayNumber}
					</p>

					{#each bookingsOn(cell.iso).slice(0, MAX_CHIPS_PER_DAY) as booking (booking.id)}
						<button
							type="button"
							class={cn(
								'block w-full truncate rounded-sm px-1 py-0.5 text-left text-[9px] font-medium ring-1 transition-opacity ring-inset hover:opacity-80 sm:text-[10px]',
								BOOKING_STATUS_CHIP_STYLES[booking.status]
							)}
							title={chipLabel(booking, 'Booked')}
							onclick={(event: MouseEvent) => {
								event.stopPropagation();
								onInspect(booking.id);
							}}
						>
							{bookingEventLabel(booking)}
						</button>
					{/each}

					{#each blockedOn(cell.iso).slice(0, MAX_CHIPS_PER_DAY) as block (block.id)}
						<span
							class="block w-full truncate rounded-sm bg-muted px-1 py-0.5 text-left text-[9px] font-medium text-muted-foreground ring-1 ring-border ring-inset sm:text-[10px]"
							title={`Blocked · ${block.vehicle?.name ?? 'vehicle'}${block.reason ? ` · ${block.reason}` : ''}`}
						>
							Blocked
						</span>
					{/each}

					{#each maintenanceOn(cell.iso).slice(0, MAX_CHIPS_PER_DAY) as record (record.id)}
						<button
							type="button"
							class={cn(
								'block w-full truncate rounded-sm px-1 py-0.5 text-left text-[9px] font-medium ring-1 transition-opacity ring-inset hover:opacity-80 sm:text-[10px]',
								MAINTENANCE_CHIP_STYLE
							)}
							title={maintenanceChipTitle(record)}
							onclick={(event: MouseEvent) => {
								event.stopPropagation();
								onInspectMaintenance(record.id);
							}}
						>
							{maintenanceEventLabel(record)}
						</button>
					{/each}

					{#each returnsOn(cell.iso).slice(0, MAX_CHIPS_PER_DAY) as booking (booking.id)}
						<button
							type="button"
							class="block w-full truncate rounded-sm border border-dashed px-1 py-0.5 text-left text-[9px] font-medium text-muted-foreground transition-opacity hover:opacity-80 sm:text-[10px]"
							title={chipLabel(booking, 'Return')}
							onclick={(event: MouseEvent) => {
								event.stopPropagation();
								onInspect(booking.id);
							}}
						>
							↩ {bookingEventLabel(booking)}
						</button>
					{/each}

					{#if hiddenChipCount(cell.iso) > 0}
						<p class="px-1 text-[9px] text-muted-foreground">+{hiddenChipCount(cell.iso)} more</p>
					{/if}
				{/if}
			</div>
		{/each}
	</div>
</div>

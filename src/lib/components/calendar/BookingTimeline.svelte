<script lang="ts">
	import {
		BOOKING_STATUS_CHIP_STYLES,
		addDays,
		bookingDaySpan,
		daysBetween,
		todayISO
	} from '#lib/const/booking.ts';
	import { bookingEventLabel, formatDate, formatDateTime, toLabel } from '#lib/const/format.ts';
	import type { BookingWithRelations } from '#lib/const/booking.ts';
	import type { VehicleRow } from '#lib/server/db/vehicles.schema.ts';
	import { cn } from '#lib/utils.ts';
	import CaretLeftIcon from 'phosphor-svelte/lib/CaretLeftIcon';
	import CaretRightIcon from 'phosphor-svelte/lib/CaretRightIcon';

	const WINDOW_DAYS = 7;

	let {
		vehicles,
		bookings,
		onInspect
	}: {
		vehicles: VehicleRow[];
		bookings: BookingWithRelations[];
		onInspect: (id: string) => void;
	} = $props();

	const todayIso = todayISO();
	let windowStart = $state(todayIso);

	const windowDays = $derived.by(() =>
		Array.from({ length: WINDOW_DAYS }, (_, index) => {
			const iso = addDays(windowStart, index);
			const date = new Date(`${iso}T00:00:00`);
			return {
				iso,
				weekday: date.toLocaleDateString('en-PH', { weekday: 'short' }),
				dayNumber: date.getDate(),
				isToday: iso === todayIso
			};
		})
	);

	type TimelineBar = {
		booking: BookingWithRelations;
		leftPercent: number;
		widthPercent: number;
	};

	// The week view stays day-granular: a bar covers every day the booking's
	// [startAt, endAt) interval touches; exact times live in the tooltip. Bars
	// are clipped to the visible window.
	const barsByVehicleId = $derived.by(() => {
		const windowEnd = addDays(windowStart, WINDOW_DAYS);
		const bars: Record<string, TimelineBar[]> = {};
		for (const vehicle of vehicles) {
			bars[vehicle.id] = [];
		}
		for (const booking of bookings) {
			const vehicleBars = bars[booking.vehicleId];
			if (!vehicleBars) continue;
			const span = bookingDaySpan(booking.startAt, booking.endAt);
			const overlapStart = span.from > windowStart ? span.from : windowStart;
			const overlapEnd = span.until < windowEnd ? span.until : windowEnd;
			if (overlapStart >= overlapEnd) continue;
			vehicleBars.push({
				booking,
				leftPercent: (daysBetween(windowStart, overlapStart) / WINDOW_DAYS) * 100,
				widthPercent: (daysBetween(overlapStart, overlapEnd) / WINDOW_DAYS) * 100
			});
		}
		return bars;
	});

	function barLabel(bar: TimelineBar): string {
		return `${bar.booking.vehicle?.name ?? 'Vehicle'} for ${bar.booking.customer?.name ?? 'customer'}, ${formatDateTime(bar.booking.startAt)} to ${formatDateTime(bar.booking.endAt)}, ${toLabel(bar.booking.status)}`;
	}

	function shiftWindow(days: number) {
		windowStart = addDays(windowStart, days);
	}
</script>

<div class="overflow-hidden rounded-md border bg-card">
	<div class="flex items-center justify-between gap-2 border-b px-3 py-2">
		<div class="flex items-center gap-1">
			<button
				type="button"
				class="flex h-7 w-7 items-center justify-center rounded-sm border bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
				aria-label="Previous week"
				onclick={() => shiftWindow(-WINDOW_DAYS)}
			>
				<CaretLeftIcon class="h-3.5 w-3.5" />
			</button>
			<button
				type="button"
				class="h-7 rounded-sm border bg-background px-2.5 text-[11px] font-medium text-foreground hover:bg-accent"
				onclick={() => (windowStart = todayIso)}
			>
				Today
			</button>
			<button
				type="button"
				class="flex h-7 w-7 items-center justify-center rounded-sm border bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
				aria-label="Next week"
				onclick={() => shiftWindow(WINDOW_DAYS)}
			>
				<CaretRightIcon class="h-3.5 w-3.5" />
			</button>
		</div>
		<p class="text-[11px] text-muted-foreground tabular-nums">
			{formatDate(windowStart)} – {formatDate(addDays(windowStart, WINDOW_DAYS - 1))}
		</p>
	</div>

	<div class="overflow-x-auto">
		<div class="min-w-[560px]">
			<div class="flex border-b bg-muted/60">
				<div class="w-40 shrink-0 px-3 py-1.5 text-[11px] font-medium text-muted-foreground">
					Vehicle
				</div>
				<div class="flex flex-1">
					{#each windowDays as day (day.iso)}
						<div
							class={cn('flex-1 border-l px-0.5 py-1 text-center', day.isToday && 'bg-primary/10')}
						>
							<p class="text-[9px] text-muted-foreground uppercase">{day.weekday}</p>
							<p
								class={cn(
									'text-[10px] font-medium tabular-nums',
									day.isToday ? 'text-primary' : 'text-foreground'
								)}
							>
								{day.dayNumber}
							</p>
						</div>
					{/each}
				</div>
			</div>

			{#each vehicles as vehicle (vehicle.id)}
				<div class="flex border-b last:border-b-0">
					<div class="w-40 shrink-0 px-3 py-1.5">
						<p class="truncate text-xs font-medium text-foreground">{vehicle.name}</p>
						<p class="font-mono text-[10px] text-muted-foreground tabular-nums">
							{vehicle.plateNumber}
						</p>
					</div>
					<div
						class="relative h-10 flex-1"
						style="background-image: repeating-linear-gradient(to right, var(--border) 0 1px, transparent 1px calc(100% / {WINDOW_DAYS}))"
					>
						{#each barsByVehicleId[vehicle.id] ?? [] as bar (bar.booking.id)}
							<button
								type="button"
								class={cn(
									'absolute top-1/2 h-6 -translate-y-1/2 overflow-hidden rounded-sm px-1.5 text-left text-[10px] font-medium ring-1 transition-opacity ring-inset hover:opacity-80',
									BOOKING_STATUS_CHIP_STYLES[bar.booking.status]
								)}
								style="left:{bar.leftPercent}%;width:{bar.widthPercent}%;"
								aria-label={barLabel(bar)}
								title={barLabel(bar)}
								onclick={() => onInspect(bar.booking.id)}
							>
								<span class="block truncate">{bookingEventLabel(bar.booking)}</span>
							</button>
						{/each}
					</div>
				</div>
			{:else}
				<div class="p-10 text-center text-xs text-muted-foreground">
					No bookable vehicles — add one in the Fleet module first.
				</div>
			{/each}
		</div>
	</div>
</div>

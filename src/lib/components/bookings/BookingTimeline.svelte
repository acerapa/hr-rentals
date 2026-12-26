<script lang="ts">
	import { BookingStatus } from '#lib/const/enum.ts';
	import { addDays, daysBetween, todayISO } from '#lib/const/booking.ts';
	import { formatDate, toLabel } from '#lib/const/format.ts';
	import type { BookingWithRelations } from '#lib/const/booking.ts';
	import type { VehicleRow } from '#lib/server/db/vehicles.schema.ts';
	import { cn } from '#lib/utils.ts';
	import CaretLeftIcon from 'phosphor-svelte/lib/CaretLeftIcon';
	import CaretRightIcon from 'phosphor-svelte/lib/CaretRightIcon';

	const WINDOW_DAYS = 14;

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

	// A booking occupies [start, end): the end date is the return day, when the
	// vehicle is bookable again. Bars are clipped to the visible window.
	const barsByVehicleId = $derived.by(() => {
		const windowEnd = addDays(windowStart, WINDOW_DAYS);
		const bars: Record<string, TimelineBar[]> = {};
		for (const vehicle of vehicles) {
			bars[vehicle.id] = [];
		}
		for (const booking of bookings) {
			const vehicleBars = bars[booking.vehicleId];
			if (!vehicleBars) continue;
			const overlapStart = booking.startDate > windowStart ? booking.startDate : windowStart;
			const overlapEnd = booking.endDate < windowEnd ? booking.endDate : windowEnd;
			if (overlapStart >= overlapEnd) continue;
			vehicleBars.push({
				booking,
				leftPercent: (daysBetween(windowStart, overlapStart) / WINDOW_DAYS) * 100,
				widthPercent: (daysBetween(overlapStart, overlapEnd) / WINDOW_DAYS) * 100
			});
		}
		return bars;
	});

	const barStyles: Record<BookingStatus, string> = {
		[BookingStatus.PENDING]: 'bg-sky-500/15 text-sky-700 ring-sky-500/30 dark:text-sky-300',
		[BookingStatus.CONFIRMED]:
			'bg-emerald-500/15 text-emerald-700 ring-emerald-500/30 dark:text-emerald-300',
		[BookingStatus.PICKED_UP]:
			'bg-amber-500/15 text-amber-700 ring-amber-500/30 dark:text-amber-300',
		[BookingStatus.COMPLETED]:
			'bg-indigo-500/15 text-indigo-700 ring-indigo-500/30 dark:text-indigo-300',
		[BookingStatus.CANCELLED]: 'bg-muted text-muted-foreground ring-transparent',
		[BookingStatus.NO_SHOW]: 'bg-rose-500/15 text-rose-700 ring-rose-500/30 dark:text-rose-300'
	};

	function barLabel(bar: TimelineBar): string {
		return `${bar.booking.vehicle?.name ?? 'Vehicle'} for ${bar.booking.customer?.name ?? 'customer'}, ${formatDate(bar.booking.startDate)} to ${formatDate(bar.booking.endDate)}, ${toLabel(bar.booking.status)}`;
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
				aria-label="Previous period"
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
				aria-label="Next period"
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
		<div class="min-w-[760px]">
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
									barStyles[bar.booking.status]
								)}
								style="left:{bar.leftPercent}%;width:{bar.widthPercent}%;"
								aria-label={barLabel(bar)}
								onclick={() => onInspect(bar.booking.id)}
							>
								<span class="block truncate">{bar.booking.customer?.name ?? 'Booking'}</span>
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

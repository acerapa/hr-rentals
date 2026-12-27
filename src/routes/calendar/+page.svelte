<script lang="ts">
	import BookingDrawer from '#lib/components/bookings/BookingDrawer.svelte';
	import BookingModal from '#lib/components/bookings/BookingModal.svelte';
	import BlockedDateModal from '#lib/components/calendar/BlockedDateModal.svelte';
	import BookingTimeline from '#lib/components/calendar/BookingTimeline.svelte';
	import CalendarMonth from '#lib/components/calendar/CalendarMonth.svelte';
	import CompleteMaintenanceModal from '#lib/components/maintenance/CompleteMaintenanceModal.svelte';
	import MaintenanceDrawer from '#lib/components/maintenance/MaintenanceDrawer.svelte';
	import {
		ACTIVE_BOOKING_STATUSES,
		BOOKING_STATUS_CHIP_STYLES,
		dayOf,
		todayISO
	} from '#lib/const/booking.ts';
	import { MAINTENANCE_CHIP_STYLE } from '#lib/const/maintenance.ts';
	import { BookingStatus } from '#lib/const/enum.ts';
	import { formatDate, formatTime, toLabel } from '#lib/const/format.ts';
	import { postFormAction } from '#lib/post-action.ts';
	import { toast } from '#lib/hooks/toast.svelte.ts';
	import { cn } from '#lib/utils.ts';
	import CalendarBlankIcon from 'phosphor-svelte/lib/CalendarBlankIcon';
	import CalendarIcon from 'phosphor-svelte/lib/CalendarIcon';
	import PlusIcon from 'phosphor-svelte/lib/PlusIcon';
	import TrashIcon from 'phosphor-svelte/lib/TrashIcon';
	import type { BookingWithRelations } from '#lib/const/booking.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const bookings = $derived(data.bookings as BookingWithRelations[]);
	const blockedDates = $derived(data.blockedDates);
	const maintenanceRecords = $derived(data.maintenanceRecords);
	const vehicles = $derived(data.vehicles);

	let viewMode = $state<'month' | 'week'>('month');
	let vehicleFilter = $state('all');
	let selectedBookingId = $state<string | null>(null);
	let isCreateOpen = $state(false);
	let createStartDate = $state<string | null>(null);
	let editingBooking = $state<BookingWithRelations | null>(null);
	let isBlockOpen = $state(false);
	let selectedMaintenanceId = $state<string | null>(null);
	let completeTargetId = $state<string | null>(null);

	const todayIso = todayISO();

	const visibleBookings = $derived(
		vehicleFilter === 'all' ? bookings : bookings.filter((b) => b.vehicleId === vehicleFilter)
	);

	const visibleVehicles = $derived(
		vehicleFilter === 'all' ? vehicles : vehicles.filter((v) => v.id === vehicleFilter)
	);

	const visibleMaintenance = $derived(
		vehicleFilter === 'all'
			? maintenanceRecords
			: maintenanceRecords.filter((record) => record.vehicleId === vehicleFilter)
	);

	const selectedMaintenance = $derived(
		maintenanceRecords.find((record) => record.id === selectedMaintenanceId) ?? null
	);

	const completeTarget = $derived(
		maintenanceRecords.find((record) => record.id === completeTargetId) ?? null
	);

	const todaysPickups = $derived(
		visibleBookings.filter(
			(b) => dayOf(b.startAt) === todayIso && ACTIVE_BOOKING_STATUSES.includes(b.status)
		)
	);

	const todaysReturns = $derived(
		visibleBookings.filter(
			(b) => dayOf(b.endAt) === todayIso && ACTIVE_BOOKING_STATUSES.includes(b.status)
		)
	);

	const selectedBooking = $derived(
		bookings.find((booking) => booking.id === selectedBookingId) ?? null
	);

	const selectedGroup = $derived.by(() => {
		if (!selectedBooking) return [];
		const key = selectedBooking.parentId ?? selectedBooking.id;
		return bookings.filter((booking) => (booking.parentId ?? booking.id) === key);
	});

	const isEditable = $derived(
		selectedBooking?.status === BookingStatus.PENDING ||
			selectedBooking?.status === BookingStatus.CONFIRMED
	);

	const statusLegend = [
		BookingStatus.PENDING,
		BookingStatus.CONFIRMED,
		BookingStatus.PICKED_UP,
		BookingStatus.COMPLETED,
		BookingStatus.CANCELLED,
		BookingStatus.NO_SHOW
	];

	function openCreate(isoDate: string | null) {
		createStartDate = isoDate;
		isCreateOpen = true;
	}

	async function submitBooking(formData: FormData): Promise<boolean> {
		const actionUrl = editingBooking ? '/bookings/?/update' : '/bookings/?/create';
		const wasSaved = await postFormAction(actionUrl, formData);
		if (wasSaved) {
			toast.show(editingBooking ? 'Booking updated' : 'Booking created');
		}
		return wasSaved;
	}

	async function runBookingAction(action: string) {
		if (!selectedBooking) return;
		const formData = new FormData();
		formData.set('id', selectedBooking.id);
		const wasDone = await postFormAction(`/bookings/?/${action}`, formData);
		if (wasDone) {
			toast.show(`Booking ${action === 'pickUp' ? 'picked up' : toLabel(action).toLowerCase()}`);
			if (action === 'cancel' || action === 'complete') {
				selectedBookingId = null;
			}
		}
	}

	async function submitBlockedDate(formData: FormData): Promise<boolean> {
		const wasBlocked = await postFormAction('/calendar/?/block', formData);
		if (wasBlocked) {
			toast.show('Dates blocked');
		}
		return wasBlocked;
	}

	async function removeBlockedDate(id: string) {
		const formData = new FormData();
		formData.set('id', id);
		const wasRemoved = await postFormAction('/calendar/?/unblock', formData);
		if (wasRemoved) {
			toast.show('Blocked dates removed');
		}
	}

	// Same lifecycle actions as the Maintenance page — one source of truth.
	async function runMaintenanceAction(action: 'start' | 'cancel') {
		if (!selectedMaintenance) return;
		const formData = new FormData();
		formData.set('id', selectedMaintenance.id);
		const wasDone = await postFormAction(`/maintenance/?/${action}`, formData);
		if (wasDone) {
			toast.show(action === 'start' ? 'Work started' : 'Maintenance cancelled');
			if (action === 'cancel') {
				selectedMaintenanceId = null;
			}
		}
	}

	async function submitCompletion(formData: FormData): Promise<boolean> {
		const wasSaved = await postFormAction('/maintenance/?/complete', formData);
		if (wasSaved) {
			toast.show('Work completed');
			selectedMaintenanceId = null;
		}
		return wasSaved;
	}
</script>

<section class="space-y-4">
	<div class="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
		<div>
			<h1 class="font-heading text-lg font-semibold tracking-tight text-foreground">Calendar</h1>
			<p class="text-xs text-muted-foreground">
				Every booking across every item — pickups, returns, and blocked dates at a glance.
			</p>
		</div>
		<div class="flex flex-wrap items-center gap-2">
			<select
				bind:value={vehicleFilter}
				aria-label="Filter by item"
				class="h-8 rounded-sm border border-input bg-background px-2 text-xs text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
			>
				<option value="all">All items</option>
				{#each vehicles as vehicle (vehicle.id)}
					<option value={vehicle.id}>{vehicle.name}</option>
				{/each}
			</select>

			<div class="inline-flex items-center gap-1">
				<button
					type="button"
					class={cn(
						'flex h-8 items-center gap-1.5 rounded-sm border px-2.5 text-xs font-medium',
						viewMode === 'month'
							? 'border-primary bg-primary text-primary-foreground'
							: 'bg-background text-muted-foreground hover:bg-accent hover:text-foreground'
					)}
					aria-label="Month view"
					onclick={() => (viewMode = 'month')}
				>
					<CalendarIcon class="h-3.5 w-3.5" />
					Month
				</button>
				<button
					type="button"
					class={cn(
						'flex h-8 items-center gap-1.5 rounded-sm border px-2.5 text-xs font-medium',
						viewMode === 'week'
							? 'border-primary bg-primary text-primary-foreground'
							: 'bg-background text-muted-foreground hover:bg-accent hover:text-foreground'
					)}
					aria-label="Week view"
					onclick={() => (viewMode = 'week')}
				>
					<CalendarBlankIcon class="h-3.5 w-3.5" />
					Week
				</button>
			</div>

			<button
				type="button"
				class="inline-flex h-8 items-center gap-1.5 rounded-sm bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
				onclick={() => openCreate(null)}
			>
				<PlusIcon class="h-3.5 w-3.5" />
				New Booking
			</button>
		</div>
	</div>

	<div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
		<div class="rounded-md border bg-card p-3">
			<p class="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
				Today's pickups · {formatDate(todayIso)}
			</p>
			{#if todaysPickups.length === 0}
				<p class="mt-1 text-xs text-muted-foreground">No pickups today.</p>
			{:else}
				<ul class="mt-1 space-y-0.5">
					{#each todaysPickups as booking (booking.id)}
						<li>
							<button
								type="button"
								class="text-left text-xs font-medium text-foreground hover:underline"
								onclick={() => (selectedBookingId = booking.id)}
							>
								{formatTime(booking.startAt)} · {booking.customer?.name ?? 'Booking'} · {booking
									.vehicle?.name ?? ''}
							</button>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
		<div class="rounded-md border bg-card p-3">
			<p class="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
				Today's returns
			</p>
			{#if todaysReturns.length === 0}
				<p class="mt-1 text-xs text-muted-foreground">No returns today.</p>
			{:else}
				<ul class="mt-1 space-y-0.5">
					{#each todaysReturns as booking (booking.id)}
						<li>
							<button
								type="button"
								class="text-left text-xs font-medium text-foreground hover:underline"
								onclick={() => (selectedBookingId = booking.id)}
							>
								{formatTime(booking.endAt)} · {booking.customer?.name ?? 'Booking'} · {booking
									.vehicle?.name ?? ''}
							</button>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	</div>

	<div class="flex flex-wrap items-center gap-x-3 gap-y-1 px-0.5">
		{#each statusLegend as status (status)}
			<span class="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
				<span
					class={cn('h-2.5 w-2.5 rounded-sm ring-1 ring-inset', BOOKING_STATUS_CHIP_STYLES[status])}
				></span>
				{toLabel(status)}
			</span>
		{/each}
		<span class="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
			<span class="h-2.5 w-2.5 rounded-sm bg-muted ring-1 ring-border ring-inset"></span>
			Blocked
		</span>
		<span class="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
			<span class={cn('h-2.5 w-2.5 rounded-sm ring-1 ring-inset', MAINTENANCE_CHIP_STYLE)}></span>
			Maintenance
		</span>
	</div>

	{#if viewMode === 'month'}
		<CalendarMonth
			bookings={visibleBookings}
			{blockedDates}
			maintenance={visibleMaintenance}
			onInspect={(id: string) => (selectedBookingId = id)}
			onInspectMaintenance={(id: string) => (selectedMaintenanceId = id)}
			onDateClick={(iso: string) => openCreate(iso)}
		/>
	{:else}
		<BookingTimeline
			vehicles={visibleVehicles}
			bookings={visibleBookings}
			onInspect={(id: string) => (selectedBookingId = id)}
		/>
	{/if}

	<div class="rounded-md border bg-card">
		<div class="flex items-center justify-between gap-2 border-b px-3 py-2">
			<p class="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
				Blocked dates (maintenance / repairs)
			</p>
			<button
				type="button"
				class="inline-flex h-7 items-center gap-1.5 rounded-sm border bg-background px-2.5 text-[11px] font-medium text-foreground hover:bg-accent"
				onclick={() => (isBlockOpen = true)}
			>
				<PlusIcon class="h-3 w-3" />
				Block Dates
			</button>
		</div>
		{#if blockedDates.length === 0}
			<p class="px-3 py-3 text-xs text-muted-foreground">
				No blocked dates — vehicles are fully bookable.
			</p>
		{:else}
			<ul class="divide-y">
				{#each blockedDates as block (block.id)}
					<li class="flex items-center justify-between gap-2 px-3 py-2">
						<div class="min-w-0">
							<p class="truncate text-xs font-medium text-foreground">
								{block.vehicle?.name ?? 'Vehicle'}
								<span class="ml-1.5 font-normal text-muted-foreground tabular-nums">
									{formatDate(block.startDate)} → {formatDate(block.endDate)}
								</span>
							</p>
							{#if block.reason}
								<p class="truncate text-[11px] text-muted-foreground">{block.reason}</p>
							{/if}
						</div>
						<button
							type="button"
							class="inline-flex h-7 shrink-0 items-center gap-1 rounded-sm px-2 text-[11px] font-medium text-destructive transition-colors hover:bg-destructive/10"
							onclick={() => removeBlockedDate(block.id)}
						>
							<TrashIcon class="h-3 w-3" />
							Remove
						</button>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</section>

{#if isCreateOpen}
	<BookingModal
		customers={data.customers}
		{vehicles}
		defaultStartDate={createStartDate ?? undefined}
		onClose={() => (isCreateOpen = false)}
		onSubmit={submitBooking}
	/>
{/if}

{#if editingBooking}
	<BookingModal
		customers={data.customers}
		{vehicles}
		editing={{
			id: editingBooking.id,
			customerId: editingBooking.customerId,
			vehicleName: editingBooking.vehicle?.name ?? 'Vehicle',
			startAt: editingBooking.startAt,
			endAt: editingBooking.endAt,
			notes: editingBooking.notes
		}}
		onClose={() => (editingBooking = null)}
		onSubmit={submitBooking}
	/>
{/if}

{#if isBlockOpen}
	<BlockedDateModal {vehicles} onClose={() => (isBlockOpen = false)} onSubmit={submitBlockedDate} />
{/if}

{#if selectedBooking}
	<BookingDrawer
		booking={selectedBooking}
		groupBookings={selectedGroup}
		onClose={() => (selectedBookingId = null)}
		onAction={runBookingAction}
		onEdit={isEditable ? () => (editingBooking = selectedBooking) : undefined}
	/>
{/if}

{#if selectedMaintenance}
	<MaintenanceDrawer
		record={selectedMaintenance}
		onClose={() => (selectedMaintenanceId = null)}
		onStart={() => runMaintenanceAction('start')}
		onOpenComplete={() => (completeTargetId = selectedMaintenance.id)}
		onCancel={() => runMaintenanceAction('cancel')}
	/>
{/if}

{#if completeTarget}
	<CompleteMaintenanceModal
		record={completeTarget}
		onClose={() => (completeTargetId = null)}
		onSubmit={submitCompletion}
	/>
{/if}

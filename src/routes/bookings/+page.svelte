<script lang="ts">
	import BookingDrawer from '#lib/components/bookings/BookingDrawer.svelte';
	import BookingModal from '#lib/components/bookings/BookingModal.svelte';
	import BookingTable from '#lib/components/bookings/BookingTable.svelte';
	import BookingTimeline from '#lib/components/bookings/BookingTimeline.svelte';
	import { BookingStatus } from '#lib/const/enum.ts';
	import type { BookingStatusFilter, BookingWithRelations } from '#lib/const/booking.ts';
	import { toLabel } from '#lib/const/format.ts';
	import { toast } from '#lib/hooks/toast.svelte.ts';
	import { invalidateAll } from '$app/navigation';
	import { deserialize } from '$app/forms';
	import CalendarPlusIcon from 'phosphor-svelte/lib/CalendarPlusIcon';
	import ListIcon from 'phosphor-svelte/lib/ListIcon';
	import CalendarBlankIcon from 'phosphor-svelte/lib/CalendarBlankIcon';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const bookings = $derived(data.bookings as BookingWithRelations[]);
	const groupSizes = $derived.by(() => {
		const sizes: Record<string, number> = {};
		for (const booking of bookings) {
			const key = booking.parentId ?? booking.id;
			sizes[key] = (sizes[key] ?? 0) + 1;
		}
		return sizes;
	});

	let statusFilter = $state<BookingStatusFilter>('All');
	let viewMode = $state<'table' | 'timeline'>('table');
	let selectedBookingId = $state<string | null>(null);
	let isCreateOpen = $state(false);

	const filteredBookings = $derived(
		statusFilter === 'All' ? bookings : bookings.filter((b) => b.status === statusFilter)
	);

	const selectedBooking = $derived(
		bookings.find((booking) => booking.id === selectedBookingId) ?? null
	);

	const selectedGroup = $derived.by(() => {
		if (!selectedBooking) return [];
		const key = selectedBooking.parentId ?? selectedBooking.id;
		return bookings.filter((booking) => (booking.parentId ?? booking.id) === key);
	});

	const statusOptions: BookingStatusFilter[] = [
		'All',
		BookingStatus.PENDING,
		BookingStatus.CONFIRMED,
		BookingStatus.PICKED_UP,
		BookingStatus.COMPLETED,
		BookingStatus.CANCELLED,
		BookingStatus.NO_SHOW
	];

	type ActionFailure = { message?: string };

	async function postAction(action: string, formData: FormData): Promise<boolean> {
		const response = await fetch(`/bookings/?/${action}`, { method: 'POST', body: formData });
		// Action responses are SvelteKit envelopes; deserialize recovers the
		// action data so failure payloads carry the server's message.
		const result = deserialize(await response.text());
		if (result.type === 'failure') {
			const failure = result.data as ActionFailure | null;
			toast.show(failure?.message ?? 'Something went wrong');
			return false;
		}
		await invalidateAll();
		return true;
	}

	async function submitBooking(formData: FormData): Promise<boolean> {
		const wasSaved = await postAction('create', formData);
		if (wasSaved) {
			toast.show('Booking created');
		}
		return wasSaved;
	}

	async function runBookingAction(action: string) {
		if (!selectedBooking) return;
		const formData = new FormData();
		formData.set('id', selectedBooking.id);
		const wasDone = await postAction(action, formData);
		if (wasDone) {
			toast.show(`Booking ${action === 'pickUp' ? 'picked up' : toLabel(action).toLowerCase()}`);
			if (action === 'cancel' || action === 'complete') {
				selectedBookingId = null;
			}
		}
	}
</script>

<section class="space-y-4">
	<div class="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
		<div>
			<h1 class="font-heading text-lg font-semibold tracking-tight text-foreground">Bookings</h1>
			<p class="text-xs text-muted-foreground">
				Reservations, pickups, and returns — one vehicle per booking, grouped when rented together.
			</p>
		</div>
		<button
			type="button"
			class="inline-flex h-8 items-center gap-1.5 rounded-sm bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
			onclick={() => (isCreateOpen = true)}
		>
			<CalendarPlusIcon class="h-3.5 w-3.5" />
			New Booking
		</button>
	</div>

	<div class="flex flex-wrap items-center justify-between gap-2">
		<div class="flex flex-wrap items-center gap-1">
			{#each statusOptions as option (option)}
				<button
					type="button"
					class={statusFilter === option
						? 'h-7 rounded-sm border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground'
						: 'h-7 rounded-sm border bg-background px-2.5 text-[11px] font-medium text-foreground hover:bg-accent'}
					onclick={() => (statusFilter = option)}
				>
					{option === 'All' ? 'All' : toLabel(option)}
					<span class="ml-1 tabular-nums opacity-70">
						{option === 'All'
							? bookings.length
							: bookings.filter((b) => b.status === option).length}
					</span>
				</button>
			{/each}
		</div>

		<div class="inline-flex items-center gap-1">
			<button
				type="button"
				class={viewMode === 'table'
					? 'flex h-7 w-7 items-center justify-center rounded-sm border border-primary bg-primary text-primary-foreground'
					: 'flex h-7 w-7 items-center justify-center rounded-sm border bg-background text-muted-foreground hover:bg-accent hover:text-foreground'}
				aria-label="Table view"
				onclick={() => (viewMode = 'table')}
			>
				<ListIcon class="h-3.5 w-3.5" />
			</button>
			<button
				type="button"
				class={viewMode === 'timeline'
					? 'flex h-7 w-7 items-center justify-center rounded-sm border border-primary bg-primary text-primary-foreground'
					: 'flex h-7 w-7 items-center justify-center rounded-sm border bg-background text-muted-foreground hover:bg-accent hover:text-foreground'}
				aria-label="Timeline view"
				onclick={() => (viewMode = 'timeline')}
			>
				<CalendarBlankIcon class="h-3.5 w-3.5" />
			</button>
		</div>
	</div>

	{#if viewMode === 'table'}
		<BookingTable
			bookings={filteredBookings}
			{groupSizes}
			onInspect={(id: string) => (selectedBookingId = id)}
		/>
	{:else}
		<BookingTimeline
			vehicles={data.vehicles}
			bookings={filteredBookings}
			onInspect={(id: string) => (selectedBookingId = id)}
		/>
	{/if}

	<div class="flex items-center justify-between px-0.5 text-[11px] text-muted-foreground">
		<span class="tabular-nums">
			Showing {filteredBookings.length} of {bookings.length} bookings
		</span>
		<span>Click any row to inspect and manage the booking lifecycle</span>
	</div>
</section>

{#if isCreateOpen}
	<BookingModal
		customers={data.customers}
		vehicles={data.vehicles}
		onClose={() => (isCreateOpen = false)}
		onSubmit={submitBooking}
	/>
{/if}

{#if selectedBooking}
	<BookingDrawer
		booking={selectedBooking}
		groupBookings={selectedGroup}
		onClose={() => (selectedBookingId = null)}
		onAction={runBookingAction}
	/>
{/if}

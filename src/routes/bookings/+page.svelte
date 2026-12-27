<script lang="ts">
	import BookingDrawer from '#lib/components/bookings/BookingDrawer.svelte';
	import BookingModal from '#lib/components/bookings/BookingModal.svelte';
	import BookingTable from '#lib/components/bookings/BookingTable.svelte';
	import { BookingStatus } from '#lib/const/enum.ts';
	import type { BookingStatusFilter, BookingWithRelations } from '#lib/const/booking.ts';
	import { toLabel } from '#lib/const/format.ts';
	import { postFormAction } from '#lib/post-action.ts';
	import { toast } from '#lib/hooks/toast.svelte.ts';
	import CalendarPlusIcon from 'phosphor-svelte/lib/CalendarPlusIcon';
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

	async function submitBooking(formData: FormData): Promise<boolean> {
		const wasSaved = await postFormAction('/bookings/?/create', formData);
		if (wasSaved) {
			toast.show('Booking created');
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
					{option === 'All' ? bookings.length : bookings.filter((b) => b.status === option).length}
				</span>
			</button>
		{/each}
	</div>

	<BookingTable
		bookings={filteredBookings}
		{groupSizes}
		onInspect={(id: string) => (selectedBookingId = id)}
	/>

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

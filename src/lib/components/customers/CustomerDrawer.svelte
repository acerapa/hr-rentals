<script lang="ts">
	import { formatDateTime, formatPeso } from '#lib/const/format.ts';
	import { BookingStatus } from '#lib/const/enum.ts';
	import type { CustomerWithCount } from '#lib/const/customer.ts';
	import BookingStatusBadge from '#lib/components/bookings/BookingStatusBadge.svelte';
	import { fade, fly } from 'svelte/transition';
	import PencilIcon from 'phosphor-svelte/lib/PencilIcon';
	import TrashIcon from 'phosphor-svelte/lib/TrashIcon';
	import XIcon from 'phosphor-svelte/lib/XIcon';

	type CustomerBooking = {
		id: string;
		startAt: string;
		endAt: string;
		status: BookingStatus;
		totalAmount: number;
		vehicle: { name: string; plateNumber: string } | null;
	};

	let {
		customer,
		bookings,
		onClose,
		onEdit,
		onDelete
	}: {
		customer: CustomerWithCount;
		bookings: CustomerBooking[];
		onClose: () => void;
		onEdit: () => void;
		onDelete: () => void;
	} = $props();

	const totalSpent = $derived(
		bookings
			.filter((booking) => booking.status === BookingStatus.COMPLETED)
			.reduce((sum, booking) => sum + booking.totalAmount, 0)
	);

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			onClose();
		}
	}

	const specCards = $derived([
		{ label: 'Total Bookings', value: String(customer.bookingCount) },
		{ label: 'Lifetime Value', value: formatPeso(totalSpent) }
	]);
</script>

<svelte:window onkeydown={handleKeydown} />

<div
	class="fixed inset-0 z-40 bg-black/40 backdrop-blur-[1px]"
	transition:fade
	onclick={onClose}
	aria-hidden="true"
></div>

<div
	class="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l bg-card shadow-2xl"
	transition:fly={{ x: '100%', duration: 220 }}
	role="dialog"
	aria-label="Customer details"
	aria-modal="true"
>
	<div class="flex items-start justify-between gap-3 border-b px-4 py-3.5">
		<div class="min-w-0">
			<h2 class="truncate font-heading text-base font-semibold text-card-foreground">
				{customer.name}
			</h2>
			<p class="mt-0.5 text-[11px] text-muted-foreground">
				{customer.email ?? 'No email'}{customer.phone ? ` • ${customer.phone}` : ''}
			</p>
		</div>
		<button
			type="button"
			class="flex h-7 w-7 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground"
			aria-label="Close drawer"
			onclick={onClose}
		>
			<XIcon class="h-4 w-4" />
		</button>
	</div>

	<div class="flex-1 space-y-4 overflow-y-auto p-4">
		<div class="grid grid-cols-2 gap-2">
			{#each specCards as spec (spec.label)}
				<div class="rounded-sm border bg-background p-2.5">
					<p class="text-[10px] tracking-wider text-muted-foreground uppercase">{spec.label}</p>
					<p class="mt-0.5 text-sm font-semibold text-foreground tabular-nums">{spec.value}</p>
				</div>
			{/each}
		</div>

		<div class="rounded-sm border bg-background">
			<p class="border-b px-3 py-2 text-[10px] tracking-wider text-muted-foreground uppercase">
				Rental History
			</p>
			{#if bookings.length === 0}
				<p class="p-4 text-center text-[11px] text-muted-foreground">
					No rentals yet — bookings for this customer will appear here.
				</p>
			{:else}
				<ul class="divide-y">
					{#each bookings as booking (booking.id)}
						<li class="flex items-center justify-between gap-2 px-3 py-2">
							<div class="min-w-0">
								<p class="truncate text-xs font-medium text-foreground">
									{booking.vehicle?.name ?? 'Vehicle'}
								</p>
								<p class="text-[10px] text-muted-foreground tabular-nums">
									{formatDateTime(booking.startAt)} → {formatDateTime(booking.endAt)}
								</p>
							</div>
							<div class="flex shrink-0 items-center gap-2">
								<span class="text-[11px] text-muted-foreground tabular-nums">
									{formatPeso(booking.totalAmount)}
								</span>
								<BookingStatusBadge status={booking.status} />
							</div>
						</li>
					{/each}
				</ul>
			{/if}
		</div>

		{#if customer.notes}
			<div class="rounded-sm border bg-muted/50 p-3">
				<p class="mb-1 text-[11px] font-semibold text-foreground">Notes</p>
				<p class="text-[11px] leading-relaxed text-muted-foreground">{customer.notes}</p>
			</div>
		{/if}
	</div>

	<div class="flex items-center justify-between gap-2 border-t bg-muted/30 px-4 py-3">
		<button
			type="button"
			class="inline-flex h-8 items-center gap-1.5 rounded-sm px-3 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10"
			onclick={onDelete}
		>
			<TrashIcon class="h-3.5 w-3.5" />
			Delete Customer
		</button>
		<button
			type="button"
			class="inline-flex h-8 items-center gap-1.5 rounded-sm bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
			onclick={onEdit}
		>
			<PencilIcon class="h-3.5 w-3.5" />
			Edit Customer
		</button>
	</div>
</div>

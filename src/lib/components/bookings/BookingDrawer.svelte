<script lang="ts">
	import { BookingStatus } from '#lib/const/enum.ts';
	import { formatDateTime, formatPeso, toLabel } from '#lib/const/format.ts';
	import type { BookingWithRelations } from '#lib/const/booking.ts';
	import { fade, fly } from 'svelte/transition';
	import ArrowCircleDownIcon from 'phosphor-svelte/lib/ArrowCircleDownIcon';
	import ArrowCircleUpIcon from 'phosphor-svelte/lib/ArrowCircleUpIcon';
	import CheckCircleIcon from 'phosphor-svelte/lib/CheckCircleIcon';
	import XCircleIcon from 'phosphor-svelte/lib/XCircleIcon';
	import XIcon from 'phosphor-svelte/lib/XIcon';
	import PencilIcon from 'phosphor-svelte/lib/PencilIcon';
	import BookingStatusBadge from './BookingStatusBadge.svelte';

	let {
		booking,
		groupBookings,
		onClose,
		onAction,
		onEdit
	}: {
		booking: BookingWithRelations;
		groupBookings: BookingWithRelations[];
		onClose: () => void;
		onAction: (action: string) => void;
		// Provided only where editing is offered; the server still enforces
		// which statuses are editable.
		onEdit?: () => void;
	} = $props();

	const isGroup = $derived(groupBookings.length > 1);

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			onClose();
		}
	}

	const availableActions = $derived.by(() => {
		switch (booking.status) {
			case BookingStatus.PENDING:
				return [
					{ action: 'confirm', label: 'Confirm', icon: CheckCircleIcon },
					{ action: 'cancel', label: 'Cancel', icon: XCircleIcon }
				];
			case BookingStatus.CONFIRMED:
				return [
					{ action: 'pickUp', label: 'Pick up', icon: ArrowCircleUpIcon },
					{ action: 'noShow', label: 'No-show', icon: XCircleIcon },
					{ action: 'cancel', label: 'Cancel', icon: XCircleIcon }
				];
			case BookingStatus.PICKED_UP:
				return [{ action: 'complete', label: 'Return', icon: ArrowCircleDownIcon }];
			default:
				return [];
		}
	});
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
	aria-label="Booking details"
	aria-modal="true"
>
	<div class="flex items-start justify-between gap-3 border-b px-4 py-3.5">
		<div class="min-w-0">
			<div class="flex items-center gap-2">
				<h2 class="truncate font-heading text-base font-semibold text-card-foreground">
					{booking.customer?.name ?? 'Booking'}
				</h2>
				<BookingStatusBadge status={booking.status} />
			</div>
			<p class="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
				{formatDateTime(booking.startAt)} → {formatDateTime(booking.endAt)}
				{#if isGroup}• Group of {groupBookings.length} vehicles{/if}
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
		<div class="rounded-sm border bg-background p-3">
			<p class="text-[10px] tracking-wider text-muted-foreground uppercase">Vehicle</p>
			<p class="mt-1 text-sm font-semibold text-foreground">
				{booking.vehicle?.name ?? 'Unknown vehicle'}
			</p>
			<p class="font-mono text-[11px] text-muted-foreground tabular-nums">
				{booking.vehicle?.plateNumber ?? ''}
			</p>
		</div>

		{#if isGroup}
			<div class="rounded-sm border bg-background p-3">
				<p class="text-[10px] tracking-wider text-muted-foreground uppercase">
					Group vehicles ({groupBookings.length})
				</p>
				<ul class="mt-1.5 space-y-1">
					{#each groupBookings as member (member.id)}
						<li class="flex items-center justify-between text-xs">
							<span class="text-foreground">{member.vehicle?.name ?? 'Unknown'}</span>
							<BookingStatusBadge status={member.status} />
						</li>
					{/each}
				</ul>
			</div>
		{/if}

		<div class="grid grid-cols-2 gap-2">
			<div class="rounded-sm border bg-background p-2.5">
				<p class="text-[10px] tracking-wider text-muted-foreground uppercase">Daily rate</p>
				<p class="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
					{formatPeso(booking.dailyRateSnapshot)}
				</p>
			</div>
			<div class="rounded-sm border bg-background p-2.5">
				<p class="text-[10px] tracking-wider text-muted-foreground uppercase">Total</p>
				<p class="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
					{formatPeso(booking.totalAmount)}
				</p>
			</div>
		</div>

		{#if booking.notes}
			<div class="rounded-sm border bg-muted/50 p-3">
				<p class="mb-1 text-[11px] font-semibold text-foreground">Notes</p>
				<p class="text-[11px] leading-relaxed text-muted-foreground">{booking.notes}</p>
			</div>
		{/if}
	</div>

	{#if availableActions.length > 0 || onEdit}
		<div class="flex items-center justify-end gap-2 border-t bg-muted/30 px-4 py-3">
			{#if onEdit}
				<button
					type="button"
					class="mr-auto inline-flex h-8 items-center gap-1.5 rounded-sm border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent"
					onclick={onEdit}
				>
					<PencilIcon class="h-3.5 w-3.5" />
					Edit
				</button>
			{/if}
			{#each availableActions as item (item.action)}
				<button
					type="button"
					class={item.action === 'cancel' || item.action === 'noShow'
						? 'inline-flex h-8 items-center gap-1.5 rounded-sm px-3 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10'
						: 'inline-flex h-8 items-center gap-1.5 rounded-sm bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90'}
					onclick={() => onAction(item.action)}
				>
					<item.icon class="h-3.5 w-3.5" />
					{item.label}
				</button>
			{/each}
		</div>
	{:else}
		<div class="border-t bg-muted/30 px-4 py-3 text-center text-[11px] text-muted-foreground">
			This booking is {toLabel(booking.status).toLowerCase()} — no actions available.
		</div>
	{/if}
</div>

<script lang="ts">
	import { MaintenanceStatus } from '#lib/const/enum.ts';
	import { formatDate, formatPeso, toLabel } from '#lib/const/format.ts';
	import type { MaintenanceWithVehicle } from '#lib/const/maintenance.ts';
	import { fade, fly } from 'svelte/transition';
	import ArrowCircleUpIcon from 'phosphor-svelte/lib/ArrowCircleUpIcon';
	import CheckCircleIcon from 'phosphor-svelte/lib/CheckCircleIcon';
	import XCircleIcon from 'phosphor-svelte/lib/XCircleIcon';
	import XIcon from 'phosphor-svelte/lib/XIcon';
	import MaintenanceStatusBadge from './MaintenanceStatusBadge.svelte';

	let {
		record,
		onClose,
		onStart,
		onOpenComplete,
		onCancel
	}: {
		record: MaintenanceWithVehicle;
		onClose: () => void;
		onStart: () => void;
		onOpenComplete: () => void;
		onCancel: () => void;
	} = $props();

	const isInProgress = $derived(record.status === MaintenanceStatus.IN_PROGRESS);
	const isScheduled = $derived(record.status === MaintenanceStatus.SCHEDULED);

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			onClose();
		}
	}

	const detailRows = $derived([
		{ label: 'Type', value: toLabel(record.type) },
		{ label: 'Scheduled', value: formatDate(record.scheduledDate) },
		{
			label: 'Completed',
			value: record.completedDate ? formatDate(record.completedDate) : '—'
		},
		{
			label: 'Odometer at service',
			value:
				record.odometerAtService !== null ? `${record.odometerAtService.toLocaleString()} km` : '—'
		},
		{ label: 'Cost', value: record.cost !== null ? formatPeso(record.cost) : '—' },
		{ label: 'Vendor', value: record.vendor ?? '—' }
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
	aria-label="Maintenance details"
	aria-modal="true"
>
	<div class="flex items-start justify-between gap-3 border-b px-4 py-3.5">
		<div class="min-w-0">
			<div class="flex items-center gap-2">
				<h2 class="truncate font-heading text-base font-semibold text-card-foreground">
					{record.vehicle?.name ?? 'Maintenance'}
				</h2>
				<MaintenanceStatusBadge status={record.status} />
			</div>
			<p class="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
				{record.vehicle?.plateNumber ?? ''}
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
		<div class="rounded-sm border bg-background">
			<dl class="divide-y">
				{#each detailRows as row (row.label)}
					<div class="flex items-center justify-between gap-2 px-3 py-2">
						<dt class="text-[11px] text-muted-foreground">{row.label}</dt>
						<dd class="text-xs font-medium text-foreground tabular-nums">{row.value}</dd>
					</div>
				{/each}
			</dl>
		</div>

		{#if record.notes}
			<div class="rounded-sm border bg-muted/50 p-3">
				<p class="mb-1 text-[11px] font-semibold text-foreground">Notes</p>
				<p class="text-[11px] leading-relaxed text-muted-foreground">{record.notes}</p>
			</div>
		{/if}

		{#if isInProgress}
			<div class="rounded-sm border border-amber-500/30 bg-amber-500/10 p-3">
				<p class="text-[11px] leading-relaxed text-amber-700 dark:text-amber-400">
					This vehicle is in the shop — new bookings over the work window are blocked until the
					record is completed or cancelled.
				</p>
			</div>
		{/if}
	</div>

	{#if isScheduled || isInProgress}
		<div class="flex items-center justify-end gap-2 border-t bg-muted/30 px-4 py-3">
			{#if isScheduled}
				<button
					type="button"
					class="inline-flex h-8 items-center gap-1.5 rounded-sm px-3 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10"
					onclick={onCancel}
				>
					<XCircleIcon class="h-3.5 w-3.5" />
					Cancel
				</button>
				<button
					type="button"
					class="inline-flex h-8 items-center gap-1.5 rounded-sm bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
					onclick={onStart}
				>
					<ArrowCircleUpIcon class="h-3.5 w-3.5" />
					Start Work
				</button>
			{:else}
				<button
					type="button"
					class="inline-flex h-8 items-center gap-1.5 rounded-sm px-3 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10"
					onclick={onCancel}
				>
					<XCircleIcon class="h-3.5 w-3.5" />
					Cancel
				</button>
				<button
					type="button"
					class="inline-flex h-8 items-center gap-1.5 rounded-sm bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
					onclick={onOpenComplete}
				>
					<CheckCircleIcon class="h-3.5 w-3.5" />
					Complete
				</button>
			{/if}
		</div>
	{/if}
</div>

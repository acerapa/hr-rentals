<script lang="ts">
	import { VehicleStatus } from '#lib/const/enum.ts';
	import { formatPeso, toLabel } from '#lib/const/format.ts';
	import type { VehicleRow } from '#lib/server/db/vehicles.schema.ts';
	import { cn } from '#lib/utils.ts';
	import { fade, fly } from 'svelte/transition';
	import TrashIcon from 'phosphor-svelte/lib/TrashIcon';
	import XIcon from 'phosphor-svelte/lib/XIcon';
	import StatusBadge from './StatusBadge.svelte';
	import VehicleCategoryIcon from './VehicleCategoryIcon.svelte';

	let {
		vehicle,
		onClose,
		onSetStatus,
		onEdit,
		onDelete
	}: {
		vehicle: VehicleRow;
		onClose: () => void;
		onSetStatus: (status: VehicleStatus) => void;
		onEdit: () => void;
		onDelete: () => void;
	} = $props();

	let activeTab = $state<'overview' | 'history' | 'maintenance'>('overview');

	const tabs = [
		{ value: 'overview', label: 'Overview' },
		{ value: 'history', label: 'Rental History' },
		{ value: 'maintenance', label: 'Maintenance & Docs' }
	] as const;

	const statusOptions = [VehicleStatus.AVAILABLE, VehicleStatus.RENTED, VehicleStatus.MAINTENANCE];

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			onClose();
		}
	}

	const specCards = $derived([
		{ label: 'Daily Rate', value: formatPeso(vehicle.dailyRate) },
		{ label: 'Odometer', value: `${vehicle.odometer.toLocaleString()} km` },
		{ label: 'Transmission', value: vehicle.transmission ? toLabel(vehicle.transmission) : 'N/A' },
		{ label: 'Fuel Type', value: vehicle.fuelType ? toLabel(vehicle.fuelType) : 'N/A' }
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
	aria-label="Vehicle details"
	aria-modal="true"
>
	<div class="flex items-start justify-between gap-3 border-b px-4 py-3.5">
		<div class="min-w-0">
			<div class="flex items-center gap-2">
				<h2 class="truncate font-heading text-base font-semibold text-card-foreground">
					{vehicle.name}
				</h2>
				<StatusBadge status={vehicle.status} />
			</div>
			<p class="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
				{vehicle.plateNumber} • {vehicle.year} • {toLabel(vehicle.category)}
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

	<div class="flex items-center justify-between gap-2 border-b bg-muted/40 px-4 py-2.5">
		<span class="text-[11px] font-medium text-muted-foreground">Status:</span>
		<div class="inline-flex items-center gap-1">
			{#each statusOptions as status (status)}
				<button
					type="button"
					class={cn(
						'h-7 rounded-sm border px-2.5 text-[11px] font-medium transition-colors',
						vehicle.status === status
							? 'border-primary bg-primary text-primary-foreground'
							: 'border-border bg-background text-foreground hover:bg-accent'
					)}
					onclick={() => onSetStatus(status)}
				>
					{toLabel(status)}
				</button>
			{/each}
		</div>
	</div>

	<div class="flex gap-4 border-b px-4">
		{#each tabs as tab (tab.value)}
			<button
				type="button"
				class={cn(
					'border-b-2 py-2.5 text-xs font-medium transition-colors',
					activeTab === tab.value
						? 'border-primary text-foreground'
						: 'border-transparent text-muted-foreground hover:text-foreground'
				)}
				onclick={() => (activeTab = tab.value)}
			>
				{tab.label}
			</button>
		{/each}
	</div>

	<div class="flex-1 space-y-4 overflow-y-auto p-4">
		{#if activeTab === 'overview'}
			<div
				class="flex h-28 flex-col items-center justify-center gap-1.5 rounded-md border bg-muted/60"
			>
				<div
					class="flex h-10 w-10 items-center justify-center rounded-md border bg-background text-primary shadow-xs"
				>
					<VehicleCategoryIcon category={vehicle.category} className="h-5 w-5" />
				</div>
				<p class="text-[11px] font-medium text-muted-foreground">
					{toLabel(vehicle.category)}
					{#if vehicle.transmission}• {toLabel(vehicle.transmission)}{/if}
					{#if vehicle.fuelType}• {toLabel(vehicle.fuelType)}{/if}
				</p>
			</div>

			<div class="grid grid-cols-2 gap-2">
				{#each specCards as spec (spec.label)}
					<div class="rounded-sm border bg-background p-2.5">
						<p class="text-[10px] tracking-wider text-muted-foreground uppercase">{spec.label}</p>
						<p class="mt-0.5 text-sm font-semibold text-foreground tabular-nums">{spec.value}</p>
					</div>
				{/each}
				<div class="col-span-2 rounded-sm border bg-background p-2.5">
					<p class="text-[10px] tracking-wider text-muted-foreground uppercase">
						VIN / Chassis No.
					</p>
					<p class="mt-0.5 font-mono text-xs font-medium text-foreground tabular-nums">
						{vehicle.vin ?? 'N/A'}
					</p>
				</div>
			</div>
		{:else if activeTab === 'history'}
			<div class="rounded-sm border bg-background p-6 text-center">
				<p class="text-xs font-medium text-foreground">No rental history yet</p>
				<p class="mt-1 text-[11px] text-muted-foreground">
					Rental records will appear here once bookings are connected.
				</p>
			</div>
		{:else}
			<div class="rounded-sm border bg-background p-6 text-center">
				<p class="text-xs font-medium text-foreground">No documents recorded</p>
				<p class="mt-1 text-[11px] text-muted-foreground">
					Registration, insurance, and service logs will appear here.
				</p>
			</div>
			<div class="rounded-sm border bg-muted/50 p-3">
				<p class="mb-1 text-[11px] font-semibold text-foreground">Operator Notes</p>
				<p class="text-[11px] leading-relaxed text-muted-foreground">
					{vehicle.notes || 'No operator notes recorded.'}
				</p>
			</div>
		{/if}
	</div>

	<div class="flex items-center justify-between gap-2 border-t bg-muted/30 px-4 py-3">
		<button
			type="button"
			class="h-8 rounded-sm px-3 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10"
			onclick={onDelete}
		>
			<span class="inline-flex items-center gap-1.5">
				<TrashIcon class="h-3.5 w-3.5" />
				Delete Vehicle
			</span>
		</button>
		<button
			type="button"
			class="h-8 rounded-sm bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
			onclick={onEdit}
		>
			Edit Vehicle
		</button>
	</div>
</div>

<script lang="ts">
	import { formatPeso, toLabel } from '#lib/const/format.ts';
	import type { VehicleRow } from '#lib/server/db/vehicles.schema.ts';
	import PencilIcon from 'phosphor-svelte/lib/PencilIcon';
	import TrashIcon from 'phosphor-svelte/lib/TrashIcon';
	import StatusBadge from './StatusBadge.svelte';
	import VehicleCategoryIcon from './VehicleCategoryIcon.svelte';

	let {
		vehicles,
		onInspect,
		onEdit,
		onDelete
	}: {
		vehicles: VehicleRow[];
		onInspect: (id: string) => void;
		onEdit: (id: string) => void;
		onDelete: (id: string) => void;
	} = $props();
</script>

<div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
	{#each vehicles as vehicle (vehicle.id)}
		<div
			class="flex cursor-pointer flex-col justify-between rounded-md border bg-card p-3 transition-colors hover:border-[var(--ring)]"
			role="button"
			tabindex="0"
			onclick={() => onInspect(vehicle.id)}
			onkeydown={(event) => {
				if (event.key === 'Enter' || event.key === ' ') {
					event.preventDefault();
					onInspect(vehicle.id);
				}
			}}
		>
			<div>
				<div class="mb-2.5 flex items-start justify-between gap-2">
					<div class="flex h-8 w-8 items-center justify-center rounded-sm bg-muted text-foreground">
						<VehicleCategoryIcon category={vehicle.category} className="h-4 w-4" />
					</div>
					<StatusBadge status={vehicle.status} />
				</div>
				<h3 class="truncate font-heading text-sm font-semibold text-card-foreground">
					{vehicle.name}
				</h3>
				<p class="mt-0.5 text-[11px] text-muted-foreground">
					{vehicle.year} • {toLabel(vehicle.transmission ?? '')} • {toLabel(vehicle.fuelType ?? '')}
				</p>
				<div class="mt-2 flex items-center gap-1.5">
					<span
						class="rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground tabular-nums"
					>
						{vehicle.plateNumber}
					</span>
					<span
						class="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-secondary-foreground"
					>
						{toLabel(vehicle.category)}
					</span>
				</div>
			</div>
			<div class="mt-3 flex items-center justify-between border-t pt-2.5">
				<span class="text-sm font-bold text-foreground tabular-nums">
					{formatPeso(vehicle.dailyRate)}<span
						class="text-[10px] font-normal text-muted-foreground"
					>
						/day
					</span>
				</span>
				<div class="flex items-center gap-0.5">
					<button
						type="button"
						class="inline-flex h-7 w-7 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-primary"
						title="Edit"
						onclick={(event) => {
							event.stopPropagation();
							onEdit(vehicle.id);
						}}
					>
						<PencilIcon class="h-3.5 w-3.5" />
					</button>
					<button
						type="button"
						class="inline-flex h-7 w-7 items-center justify-center rounded-sm text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
						title="Delete"
						onclick={(event) => {
							event.stopPropagation();
							onDelete(vehicle.id);
						}}
					>
						<TrashIcon class="h-3.5 w-3.5" />
					</button>
				</div>
			</div>
		</div>
	{/each}
</div>

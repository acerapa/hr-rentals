<script lang="ts">
	import { formatPeso, toLabel } from '#lib/const/format.ts';
	import type { VehicleRow } from '#lib/server/db/vehicles.schema.ts';
	import EyeIcon from 'phosphor-svelte/lib/EyeIcon';
	import PencilIcon from 'phosphor-svelte/lib/PencilIcon';
	import TrashIcon from 'phosphor-svelte/lib/TrashIcon';
	import StatusBadge from './StatusBadge.svelte';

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

	function powertrainLabel(vehicle: VehicleRow): string {
		return [vehicle.transmission, vehicle.fuelType]
			.flatMap((part) => (part ? [toLabel(part)] : []))
			.join(' • ');
	}
</script>

<div class="overflow-hidden rounded-md border bg-card">
	<div class="overflow-x-auto">
		<table class="w-full border-collapse text-left">
			<thead>
				<tr class="border-b bg-muted/60 text-[11px] font-medium text-muted-foreground">
					<th class="h-8 pr-2 pl-3.5 font-medium">Vehicle</th>
					<th class="h-8 px-2 font-medium">Plate</th>
					<th class="h-8 px-2 font-medium">Category</th>
					<th class="hidden h-8 px-2 font-medium md:table-cell">Powertrain</th>
					<th class="h-8 px-2 font-medium">Status</th>
					<th class="h-8 px-2 text-right font-medium">Daily Rate</th>
					<th class="h-8 pr-3.5 pl-2 text-right font-medium">Actions</th>
				</tr>
			</thead>
			<tbody class="divide-y text-xs">
				{#each vehicles as vehicle (vehicle.id)}
					<tr
						class="cursor-pointer transition-colors hover:bg-muted"
						onclick={() => onInspect(vehicle.id)}
					>
						<td class="h-11 pr-2 pl-3.5">
							<div class="flex items-center gap-2.5">
								<span class="h-2 w-2 shrink-0 rounded-full" style="background-color:{vehicle.color}"
								></span>
								<div class="min-w-0">
									<p class="truncate leading-tight font-medium text-foreground">{vehicle.name}</p>
									<p class="text-[11px] leading-tight text-muted-foreground tabular-nums">
										{vehicle.year} • {vehicle.odometer.toLocaleString()} km
									</p>
								</div>
							</div>
						</td>
						<td class="h-11 px-2">
							<span
								class="rounded border bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground tabular-nums"
							>
								{vehicle.plateNumber}
							</span>
						</td>
						<td class="h-11 px-2 font-medium text-muted-foreground">{toLabel(vehicle.category)}</td>
						<td class="hidden h-11 px-2 text-muted-foreground md:table-cell">
							{powertrainLabel(vehicle)}
						</td>
						<td class="h-11 px-2"><StatusBadge status={vehicle.status} /></td>
						<td class="h-11 px-2 text-right font-semibold text-foreground tabular-nums">
							{formatPeso(vehicle.dailyRate)}<span
								class="text-[10px] font-normal text-muted-foreground"
							>
								/d
							</span>
						</td>
						<td
							class="h-11 pr-3.5 pl-2 text-right whitespace-nowrap"
							onclick={(event) => event.stopPropagation()}
						>
							<div class="inline-flex items-center gap-0.5">
								<button
									type="button"
									class="inline-flex h-7 w-7 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground"
									title="View"
									onclick={() => onInspect(vehicle.id)}
								>
									<EyeIcon class="h-3.5 w-3.5" />
								</button>
								<button
									type="button"
									class="inline-flex h-7 w-7 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-primary"
									title="Edit"
									onclick={() => onEdit(vehicle.id)}
								>
									<PencilIcon class="h-3.5 w-3.5" />
								</button>
								<button
									type="button"
									class="inline-flex h-7 w-7 items-center justify-center rounded-sm text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
									title="Delete"
									onclick={() => onDelete(vehicle.id)}
								>
									<TrashIcon class="h-3.5 w-3.5" />
								</button>
							</div>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>

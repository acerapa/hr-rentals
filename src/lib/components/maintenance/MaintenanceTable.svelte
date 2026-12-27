<script lang="ts">
	import { formatDate, toLabel } from '#lib/const/format.ts';
	import type { MaintenanceWithVehicle } from '#lib/const/maintenance.ts';
	import EyeIcon from 'phosphor-svelte/lib/EyeIcon';
	import MaintenanceStatusBadge from './MaintenanceStatusBadge.svelte';

	let {
		records,
		onInspect
	}: {
		records: MaintenanceWithVehicle[];
		onInspect: (id: string) => void;
	} = $props();
</script>

<div class="overflow-hidden rounded-md border bg-card">
	<div class="overflow-x-auto">
		<table class="w-full border-collapse text-left">
			<thead>
				<tr class="border-b bg-muted/60 text-[11px] font-medium text-muted-foreground">
					<th class="h-8 pr-2 pl-3.5 font-medium">Vehicle</th>
					<th class="h-8 px-2 font-medium">Type</th>
					<th class="h-8 px-2 font-medium">Status</th>
					<th class="h-8 px-2 font-medium">Scheduled</th>
					<th class="hidden h-8 px-2 font-medium md:table-cell">Vendor</th>
					<th class="h-8 pr-3.5 pl-2 text-right font-medium">Actions</th>
				</tr>
			</thead>
			<tbody class="divide-y text-xs">
				{#each records as record (record.id)}
					<tr
						class="cursor-pointer transition-colors hover:bg-muted"
						onclick={() => onInspect(record.id)}
					>
						<td class="h-11 pr-2 pl-3.5">
							<span class="font-medium text-foreground">
								{record.vehicle?.name ?? 'Unknown vehicle'}
							</span>
							<span class="ml-1.5 font-mono text-[10px] text-muted-foreground tabular-nums">
								{record.vehicle?.plateNumber ?? ''}
							</span>
						</td>
						<td class="px-2 text-muted-foreground">{toLabel(record.type)}</td>
						<td class="px-2"><MaintenanceStatusBadge status={record.status} /></td>
						<td class="px-2 text-muted-foreground tabular-nums">
							{formatDate(record.scheduledDate)}
						</td>
						<td class="hidden px-2 text-muted-foreground md:table-cell">
							{record.vendor ?? '—'}
						</td>
						<td class="h-11 pr-3.5 pl-2 text-right">
							<button
								type="button"
								class="inline-flex h-7 w-7 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground"
								aria-label="Inspect maintenance record"
								onclick={() => onInspect(record.id)}
							>
								<EyeIcon class="h-3.5 w-3.5" />
							</button>
						</td>
					</tr>
				{:else}
					<tr>
						<td colspan="6" class="p-10 text-center text-xs text-muted-foreground">
							No maintenance records yet — log one to start tracking vehicle health.
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>

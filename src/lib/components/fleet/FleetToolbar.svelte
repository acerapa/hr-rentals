<script lang="ts">
	import { VehicleCategory, VehicleStatus } from '#lib/const/enum.ts';
	import type { FleetCounts, FleetStatusFilter } from '#lib/const/fleet.ts';
	import { toLabel } from '#lib/const/format.ts';
	import { cn } from '#lib/utils.ts';
	import ListIcon from 'phosphor-svelte/lib/ListIcon';
	import SquaresFourIcon from 'phosphor-svelte/lib/SquaresFourIcon';

	let {
		counts,
		statusFilter = $bindable(),
		categoryFilter = $bindable(),
		viewMode = $bindable()
	}: {
		counts: FleetCounts;
		statusFilter: FleetStatusFilter;
		categoryFilter: 'All' | VehicleCategory;
		viewMode: 'table' | 'grid';
	} = $props();

	type StatusPill = { value: FleetStatusFilter; label: string; count: number };

	const statusPills: StatusPill[] = $derived.by(() => [
		{ value: 'All', label: 'All', count: counts.total },
		{ value: VehicleStatus.AVAILABLE, label: 'Available', count: counts.available },
		{ value: VehicleStatus.RENTED, label: 'Rented', count: counts.rented },
		{ value: VehicleStatus.MAINTENANCE, label: 'Maintenance', count: counts.maintenance }
	]);

	const categories = Object.values(VehicleCategory);

	const pillClasses = (isActive: boolean) =>
		isActive
			? 'bg-primary text-primary-foreground'
			: 'text-muted-foreground hover:bg-accent hover:text-foreground';

	const viewButtonClasses = (isActive: boolean) =>
		isActive
			? 'bg-background text-foreground shadow-xs'
			: 'text-muted-foreground hover:text-foreground';
</script>

<div
	class="flex flex-col justify-between gap-2.5 rounded-md border bg-card p-2 md:flex-row md:items-center"
>
	<div class="no-scrollbar flex items-center gap-1 overflow-x-auto">
		{#each statusPills as pill (pill.value)}
			<button
				type="button"
				class={cn(
					'inline-flex h-7 shrink-0 items-center gap-1.5 rounded-sm px-2.5 text-xs font-medium transition-colors',
					pillClasses(statusFilter === pill.value)
				)}
				onclick={() => (statusFilter = pill.value)}
			>
				{pill.label}
				<span class="text-[10px] tabular-nums opacity-75">{pill.count}</span>
			</button>
		{/each}
	</div>

	<div class="flex items-center justify-between gap-2 md:justify-end">
		<select
			bind:value={categoryFilter}
			class="h-8 cursor-pointer rounded-sm border border-input bg-background pr-7 pl-2.5 text-xs font-medium text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
		>
			<option value="All">All Categories</option>
			{#each categories as category (category)}
				<option value={category}>{toLabel(category)}</option>
			{/each}
		</select>

		<div class="inline-flex items-center rounded-sm border bg-muted p-0.5">
			<button
				type="button"
				class={cn(
					'inline-flex h-6 items-center gap-1 rounded-[calc(var(--radius-sm)-2px)] px-2 text-[11px] font-medium transition-all',
					viewButtonClasses(viewMode === 'table')
				)}
				title="Table view"
				onclick={() => (viewMode = 'table')}
			>
				<ListIcon class="h-3.5 w-3.5" />
				<span class="hidden sm:inline">Table</span>
			</button>
			<button
				type="button"
				class={cn(
					'inline-flex h-6 items-center gap-1 rounded-[calc(var(--radius-sm)-2px)] px-2 text-[11px] font-medium transition-all',
					viewButtonClasses(viewMode === 'grid')
				)}
				title="Card grid view"
				onclick={() => (viewMode = 'grid')}
			>
				<SquaresFourIcon class="h-3.5 w-3.5" />
				<span class="hidden sm:inline">Grid</span>
			</button>
		</div>
	</div>
</div>

<style>
	.no-scrollbar {
		-ms-overflow-style: none;
		scrollbar-width: none;
	}
	.no-scrollbar::-webkit-scrollbar {
		display: none;
	}
</style>

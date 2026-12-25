<script lang="ts">
	import { VehicleStatus } from '#lib/const/enum.ts';
	import type { FleetCounts, FleetStatusFilter } from '#lib/const/fleet.ts';
	import { cn } from '#lib/utils.ts';

	let {
		counts,
		activeStatus,
		onSelect
	}: {
		counts: FleetCounts;
		activeStatus: FleetStatusFilter;
		onSelect: (status: FleetStatusFilter) => void;
	} = $props();

	type KpiCard = {
		status: FleetStatusFilter;
		label: string;
		value: number;
		dotClass: string;
		valueClass: string;
	};

	const cards: KpiCard[] = $derived.by(() => [
		{
			status: 'All',
			label: 'Total Fleet',
			value: counts.total,
			dotClass: 'bg-primary',
			valueClass: 'text-card-foreground'
		},
		{
			status: VehicleStatus.AVAILABLE,
			label: 'Available',
			value: counts.available,
			dotClass: 'bg-emerald-500',
			valueClass: 'text-emerald-600 dark:text-emerald-400'
		},
		{
			status: VehicleStatus.RENTED,
			label: 'Rented',
			value: counts.rented,
			dotClass: 'bg-amber-500',
			valueClass: 'text-amber-600 dark:text-amber-400'
		},
		{
			status: VehicleStatus.MAINTENANCE,
			label: 'In Maintenance',
			value: counts.maintenance,
			dotClass: 'bg-rose-500',
			valueClass: 'text-rose-600 dark:text-rose-400'
		}
	]);
</script>

<div class="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
	{#each cards as card (card.status)}
		<button
			type="button"
			class={cn(
				'rounded-md border bg-card p-3 text-left transition-all hover:bg-accent/50',
				activeStatus === card.status
					? 'border-primary shadow-[0_0_0_1px_var(--primary)]'
					: 'border-border'
			)}
			onclick={() => onSelect(card.status)}
		>
			<span class="flex items-center justify-between">
				<span class="text-[11px] font-medium text-muted-foreground">{card.label}</span>
				<span class={cn('h-1.5 w-1.5 rounded-full', card.dotClass)}></span>
			</span>
			<p class={cn('mt-1 font-heading text-xl font-bold tabular-nums', card.valueClass)}>
				{card.value}
			</p>
		</button>
	{/each}
</div>

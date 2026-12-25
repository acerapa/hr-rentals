<script lang="ts">
	import { VehicleStatus } from '#lib/const/enum.ts';
	import { toLabel } from '#lib/const/format.ts';
	import { cn } from '#lib/utils.ts';

	let { status }: { status: VehicleStatus } = $props();

	const badgeStyles: Record<VehicleStatus, string> = {
		[VehicleStatus.AVAILABLE]:
			'bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:text-emerald-400',
		[VehicleStatus.RENTED]: 'bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-400',
		[VehicleStatus.MAINTENANCE]: 'bg-rose-500/10 text-rose-700 ring-rose-500/20 dark:text-rose-400',
		[VehicleStatus.INACTIVE]: 'bg-muted text-muted-foreground ring-transparent'
	};

	const dotStyles: Record<VehicleStatus, string> = {
		[VehicleStatus.AVAILABLE]: 'bg-emerald-500',
		[VehicleStatus.RENTED]: 'bg-amber-500',
		[VehicleStatus.MAINTENANCE]: 'bg-rose-500',
		[VehicleStatus.INACTIVE]: 'bg-muted-foreground'
	};
</script>

<span
	class={cn(
		'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset',
		badgeStyles[status]
	)}
>
	<span class={cn('h-1.5 w-1.5 rounded-full', dotStyles[status])}></span>
	{toLabel(status)}
</span>

<script lang="ts">
	import { MaintenanceStatus } from '#lib/const/enum.ts';
	import { toLabel } from '#lib/const/format.ts';
	import { cn } from '#lib/utils.ts';

	let { status }: { status: MaintenanceStatus } = $props();

	const badgeStyles: Record<MaintenanceStatus, string> = {
		[MaintenanceStatus.SCHEDULED]: 'bg-sky-500/10 text-sky-700 ring-sky-500/20 dark:text-sky-400',
		[MaintenanceStatus.IN_PROGRESS]:
			'bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-400',
		[MaintenanceStatus.COMPLETED]:
			'bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:text-emerald-400',
		[MaintenanceStatus.CANCELLED]: 'bg-muted text-muted-foreground ring-transparent'
	};

	const dotStyles: Record<MaintenanceStatus, string> = {
		[MaintenanceStatus.SCHEDULED]: 'bg-sky-500',
		[MaintenanceStatus.IN_PROGRESS]: 'bg-amber-500',
		[MaintenanceStatus.COMPLETED]: 'bg-emerald-500',
		[MaintenanceStatus.CANCELLED]: 'bg-muted-foreground'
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

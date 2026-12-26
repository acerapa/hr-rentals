<script lang="ts">
	import { BookingStatus } from '#lib/const/enum.ts';
	import { toLabel } from '#lib/const/format.ts';
	import { cn } from '#lib/utils.ts';

	let { status }: { status: BookingStatus } = $props();

	const badgeStyles: Record<BookingStatus, string> = {
		[BookingStatus.PENDING]: 'bg-sky-500/10 text-sky-700 ring-sky-500/20 dark:text-sky-400',
		[BookingStatus.CONFIRMED]:
			'bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:text-emerald-400',
		[BookingStatus.PICKED_UP]:
			'bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-400',
		[BookingStatus.COMPLETED]:
			'bg-indigo-500/10 text-indigo-700 ring-indigo-500/20 dark:text-indigo-400',
		[BookingStatus.CANCELLED]: 'bg-muted text-muted-foreground ring-transparent',
		[BookingStatus.NO_SHOW]: 'bg-rose-500/10 text-rose-700 ring-rose-500/20 dark:text-rose-400'
	};

	const dotStyles: Record<BookingStatus, string> = {
		[BookingStatus.PENDING]: 'bg-sky-500',
		[BookingStatus.CONFIRMED]: 'bg-emerald-500',
		[BookingStatus.PICKED_UP]: 'bg-amber-500',
		[BookingStatus.COMPLETED]: 'bg-indigo-500',
		[BookingStatus.CANCELLED]: 'bg-muted-foreground',
		[BookingStatus.NO_SHOW]: 'bg-rose-500'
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

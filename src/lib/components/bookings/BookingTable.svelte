<script lang="ts">
	import { formatDateTime, formatPeso } from '#lib/const/format.ts';
	import type { BookingWithRelations } from '#lib/const/booking.ts';
	import EyeIcon from 'phosphor-svelte/lib/EyeIcon';
	import BookingStatusBadge from './BookingStatusBadge.svelte';

	let {
		bookings,
		groupSizes,
		onInspect
	}: {
		bookings: BookingWithRelations[];
		groupSizes: Record<string, number>;
		onInspect: (id: string) => void;
	} = $props();
</script>

<div class="overflow-hidden rounded-md border bg-card">
	<div class="overflow-x-auto">
		<table class="w-full border-collapse text-left">
			<thead>
				<tr class="border-b bg-muted/60 text-[11px] font-medium text-muted-foreground">
					<th class="h-8 pr-2 pl-3.5 font-medium">Customer</th>
					<th class="h-8 px-2 font-medium">Vehicle</th>
					<th class="h-8 px-2 font-medium">Dates</th>
					<th class="h-8 px-2 font-medium">Status</th>
					<th class="h-8 px-2 text-right font-medium">Total</th>
					<th class="h-8 pr-3.5 pl-2 text-right font-medium">Actions</th>
				</tr>
			</thead>
			<tbody class="divide-y text-xs">
				{#each bookings as booking (booking.id)}
					<tr
						class="cursor-pointer transition-colors hover:bg-muted"
						onclick={() => onInspect(booking.id)}
					>
						<td class="h-11 pr-2 pl-3.5 font-medium text-foreground">
							{booking.customer?.name ?? 'Unknown customer'}
						</td>
						<td class="px-2">
							<span class="text-foreground">{booking.vehicle?.name ?? 'Unknown vehicle'}</span>
							<span class="ml-1.5 font-mono text-[10px] text-muted-foreground tabular-nums">
								{booking.vehicle?.plateNumber ?? ''}
							</span>
							{#if (groupSizes[booking.parentId ?? booking.id] ?? 1) > 1}
								<span
									class="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
								>
									Group of {groupSizes[booking.parentId ?? booking.id]}
								</span>
							{/if}
						</td>
						<td class="px-2 text-muted-foreground tabular-nums">
							{formatDateTime(booking.startAt)} → {formatDateTime(booking.endAt)}
						</td>
						<td class="px-2"><BookingStatusBadge status={booking.status} /></td>
						<td class="px-2 text-right font-medium text-foreground tabular-nums">
							{formatPeso(booking.totalAmount)}
						</td>
						<td class="h-11 pr-3.5 pl-2 text-right">
							<button
								type="button"
								class="inline-flex h-7 w-7 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground"
								aria-label="Inspect booking"
								onclick={() => onInspect(booking.id)}
							>
								<EyeIcon class="h-3.5 w-3.5" />
							</button>
						</td>
					</tr>
				{:else}
					<tr>
						<td colspan="6" class="p-10 text-center text-xs text-muted-foreground">
							No bookings yet — create the first one to get started.
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>

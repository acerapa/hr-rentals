<script lang="ts">
	import type { CustomerWithCount } from '#lib/const/customer.ts';
	import PencilIcon from 'phosphor-svelte/lib/PencilIcon';
	import TrashIcon from 'phosphor-svelte/lib/TrashIcon';

	let {
		customers,
		onInspect,
		onEdit,
		onDelete
	}: {
		customers: CustomerWithCount[];
		onInspect: (id: string) => void;
		onEdit: (id: string) => void;
		onDelete: (id: string) => void;
	} = $props();
</script>

<div class="overflow-hidden rounded-md border bg-card">
	<div class="overflow-x-auto">
		<table class="w-full border-collapse text-left">
			<thead>
				<tr class="border-b bg-muted/60 text-[11px] font-medium text-muted-foreground">
					<th class="h-8 pr-2 pl-3.5 font-medium">Name</th>
					<th class="h-8 px-2 font-medium">Email</th>
					<th class="hidden h-8 px-2 font-medium md:table-cell">Phone</th>
					<th class="h-8 px-2 text-right font-medium">Bookings</th>
					<th class="h-8 pr-3.5 pl-2 text-right font-medium">Actions</th>
				</tr>
			</thead>
			<tbody class="divide-y text-xs">
				{#each customers as customer (customer.id)}
					<tr
						class="cursor-pointer transition-colors hover:bg-muted"
						onclick={() => onInspect(customer.id)}
					>
						<td class="h-11 pr-2 pl-3.5 font-medium text-foreground">{customer.name}</td>
						<td class="px-2 text-muted-foreground">{customer.email ?? '—'}</td>
						<td class="hidden px-2 text-muted-foreground tabular-nums md:table-cell">
							{customer.phone ?? '—'}
						</td>
						<td class="px-2 text-right text-muted-foreground tabular-nums">
							{customer.bookingCount}
						</td>
						<td class="h-11 pr-3.5 pl-2 text-right">
							<div class="inline-flex items-center gap-0.5">
								<button
									type="button"
									class="inline-flex h-7 w-7 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground"
									aria-label={`Edit ${customer.name}`}
									onclick={(event) => {
										event.stopPropagation();
										onEdit(customer.id);
									}}
								>
									<PencilIcon class="h-3.5 w-3.5" />
								</button>
								<button
									type="button"
									class="inline-flex h-7 w-7 items-center justify-center rounded-sm text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
									aria-label={`Delete ${customer.name}`}
									onclick={(event) => {
										event.stopPropagation();
										onDelete(customer.id);
									}}
								>
									<TrashIcon class="h-3.5 w-3.5" />
								</button>
							</div>
						</td>
					</tr>
				{:else}
					<tr>
						<td colspan="5" class="p-10 text-center text-xs text-muted-foreground">
							No customers yet — add one, or it gets created automatically when you book.
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>

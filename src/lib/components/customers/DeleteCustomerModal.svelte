<script lang="ts">
	import type { CustomerWithCount } from '#lib/const/customer.ts';
	import { fade } from 'svelte/transition';

	let {
		customer,
		onCancel,
		onConfirm
	}: {
		customer: CustomerWithCount;
		onCancel: () => void;
		onConfirm: () => void;
	} = $props();
</script>

<div class="fixed inset-0 z-50 flex items-center justify-center p-4" transition:fade>
	<div
		class="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
		onclick={onCancel}
		aria-hidden="true"
	></div>

	<div
		class="relative z-10 w-full max-w-sm rounded-lg border bg-card p-5 shadow-2xl"
		role="alertdialog"
	>
		<h3 class="font-heading text-sm font-semibold text-card-foreground">Delete customer?</h3>
		<p class="mt-1.5 text-xs leading-relaxed text-muted-foreground">
			Delete "{customer.name}"? Customers with bookings can't be deleted until their bookings are
			removed. This cannot be undone.
		</p>
		<div class="mt-4 flex items-center justify-end gap-2">
			<button
				type="button"
				class="h-8 rounded-sm border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent"
				onclick={onCancel}
			>
				Cancel
			</button>
			<button
				type="button"
				class="h-8 rounded-sm bg-destructive px-3 text-xs font-medium text-white transition-opacity hover:opacity-90"
				onclick={onConfirm}
			>
				Delete
			</button>
		</div>
	</div>
</div>

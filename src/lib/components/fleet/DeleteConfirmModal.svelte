<script lang="ts">
	import type { VehicleRow } from '#lib/server/db/vehicles.schema.ts';
	import { fade } from 'svelte/transition';

	let {
		vehicle,
		onCancel,
		onConfirm
	}: {
		vehicle: VehicleRow;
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
		<h3 class="font-heading text-sm font-semibold text-card-foreground">
			Remove vehicle from fleet?
		</h3>
		<p class="mt-1.5 text-xs leading-relaxed text-muted-foreground">
			Remove "{vehicle.name} ({vehicle.plateNumber})" from your active fleet? This cannot be undone.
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
				Remove
			</button>
		</div>
	</div>
</div>

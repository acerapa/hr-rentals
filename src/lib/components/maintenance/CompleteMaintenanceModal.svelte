<script lang="ts">
	import { todayISO } from '#lib/const/booking.ts';
	import type { MaintenanceWithVehicle } from '#lib/const/maintenance.ts';
	import { fade } from 'svelte/transition';
	import XIcon from 'phosphor-svelte/lib/XIcon';

	let {
		record,
		onClose,
		onSubmit
	}: {
		record: MaintenanceWithVehicle;
		onClose: () => void;
		onSubmit: (formData: FormData) => Promise<boolean>;
	} = $props();

	// The modal is remounted for every open, so initializing once at init is
	// intentional — later prop changes must not rewrite edits.
	// svelte-ignore state_referenced_locally
	let form = $state({
		completedDate: todayISO(),
		odometer: record.vehicle ? String(record.vehicle.odometer) : '',
		cost: ''
	});

	let isSubmitting = $state(false);

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			onClose();
		}
	}

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		if (isSubmitting) return;

		const formData = new FormData();
		formData.set('id', record.id);
		formData.set('completed_date', form.completedDate);
		formData.set('odometer_at_service', form.odometer);
		formData.set('cost', form.cost);

		isSubmitting = true;
		const wasSaved = await onSubmit(formData);
		isSubmitting = false;
		if (wasSaved) {
			onClose();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="fixed inset-0 z-50 flex items-center justify-center p-4" transition:fade>
	<div
		class="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
		onclick={onClose}
		aria-hidden="true"
	></div>

	<div
		class="relative z-10 w-full max-w-sm overflow-hidden rounded-lg border bg-card shadow-2xl"
		role="dialog"
		aria-label="Complete maintenance"
	>
		<div class="flex items-center justify-between border-b px-4 py-3">
			<h3 class="font-heading text-sm font-semibold text-card-foreground">Complete Work</h3>
			<button
				type="button"
				class="flex h-7 w-7 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground"
				aria-label="Close dialog"
				onclick={onClose}
			>
				<XIcon class="h-4 w-4" />
			</button>
		</div>

		<form class="space-y-3 p-4" onsubmit={handleSubmit}>
			<div>
				<label class="mb-1 block text-[11px] font-medium text-foreground" for="field-completed">
					Completed date *
				</label>
				<input
					id="field-completed"
					required
					type="date"
					bind:value={form.completedDate}
					class="h-8 w-full rounded-sm border border-input bg-background px-2.5 text-xs text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
				/>
			</div>

			<div>
				<label class="mb-1 block text-[11px] font-medium text-foreground" for="field-odometer">
					Odometer (km)
				</label>
				<input
					id="field-odometer"
					type="number"
					min="0"
					bind:value={form.odometer}
					class="h-8 w-full rounded-sm border border-input bg-background px-2.5 text-xs text-foreground tabular-nums focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
				/>
				<p class="mt-1 text-[10px] text-muted-foreground">
					Updates the vehicle's odometer. Cannot be lower than the current reading.
				</p>
			</div>

			<div>
				<label class="mb-1 block text-[11px] font-medium text-foreground" for="field-cost">
					Cost (₱)
				</label>
				<input
					id="field-cost"
					type="number"
					min="0"
					placeholder="0"
					bind:value={form.cost}
					class="h-8 w-full rounded-sm border border-input bg-background px-2.5 text-xs text-foreground tabular-nums focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
				/>
			</div>

			<div class="flex items-center justify-end gap-2 border-t pt-3">
				<button
					type="button"
					class="h-8 rounded-sm border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent"
					onclick={onClose}
				>
					Cancel
				</button>
				<button
					type="submit"
					disabled={isSubmitting}
					class="h-8 rounded-sm bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
				>
					{isSubmitting ? 'Saving…' : 'Mark Completed'}
				</button>
			</div>
		</form>
	</div>
</div>

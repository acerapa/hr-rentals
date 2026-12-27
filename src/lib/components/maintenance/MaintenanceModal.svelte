<script lang="ts">
	import { MaintenanceType } from '#lib/const/enum.ts';
	import { toLabel } from '#lib/const/format.ts';
	import type { VehicleRow } from '#lib/server/db/vehicles.schema.ts';
	import { fade } from 'svelte/transition';
	import XIcon from 'phosphor-svelte/lib/XIcon';

	let {
		vehicles,
		onClose,
		onSubmit
	}: {
		vehicles: VehicleRow[];
		onClose: () => void;
		onSubmit: (formData: FormData) => Promise<boolean>;
	} = $props();

	// The modal is remounted for every open, so initializing from props once
	// at init is intentional — later prop changes must not rewrite edits.
	// svelte-ignore state_referenced_locally
	let form = $state({
		vehicleId: vehicles[0]?.id ?? '',
		type: MaintenanceType.SERVICE,
		scheduledDate: '',
		vendor: '',
		notes: ''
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
		formData.set('vehicle_id', form.vehicleId);
		formData.set('type', form.type);
		formData.set('scheduled_date', form.scheduledDate);
		formData.set('vendor', form.vendor);
		formData.set('notes', form.notes);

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
		class="relative z-10 w-full max-w-md overflow-hidden rounded-lg border bg-card shadow-2xl"
		role="dialog"
		aria-label="Log maintenance"
	>
		<div class="flex items-center justify-between border-b px-4 py-3">
			<h3 class="font-heading text-sm font-semibold text-card-foreground">Log Maintenance</h3>
			<button
				type="button"
				class="flex h-7 w-7 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground"
				aria-label="Close dialog"
				onclick={onClose}
			>
				<XIcon class="h-4 w-4" />
			</button>
		</div>

		<form class="max-h-[78vh] space-y-3 overflow-y-auto p-4" onsubmit={handleSubmit}>
			<div>
				<label class="mb-1 block text-[11px] font-medium text-foreground" for="field-vehicle">
					Vehicle *
				</label>
				<select
					id="field-vehicle"
					required
					bind:value={form.vehicleId}
					class="h-8 w-full rounded-sm border border-input bg-background px-2 text-xs text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
				>
					{#each vehicles as vehicle (vehicle.id)}
						<option value={vehicle.id}>{vehicle.name} ({vehicle.plateNumber})</option>
					{/each}
				</select>
			</div>

			<div class="grid grid-cols-2 gap-2.5">
				<div>
					<label class="mb-1 block text-[11px] font-medium text-foreground" for="field-type">
						Type *
					</label>
					<select
						id="field-type"
						bind:value={form.type}
						class="h-8 w-full rounded-sm border border-input bg-background px-2 text-xs text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
					>
						{#each Object.values(MaintenanceType) as type (type)}
							<option value={type}>{toLabel(type)}</option>
						{/each}
					</select>
				</div>
				<div>
					<label class="mb-1 block text-[11px] font-medium text-foreground" for="field-scheduled">
						Scheduled date *
					</label>
					<input
						id="field-scheduled"
						required
						type="date"
						bind:value={form.scheduledDate}
						class="h-8 w-full rounded-sm border border-input bg-background px-2.5 text-xs text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
					/>
				</div>
			</div>

			<div>
				<label class="mb-1 block text-[11px] font-medium text-foreground" for="field-vendor">
					Vendor / Mechanic
				</label>
				<input
					id="field-vendor"
					type="text"
					placeholder="e.g. City Auto Service"
					bind:value={form.vendor}
					class="h-8 w-full rounded-sm border border-input bg-background px-2.5 text-xs text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
				/>
			</div>

			<div>
				<label class="mb-1 block text-[11px] font-medium text-foreground" for="field-notes">
					Notes
				</label>
				<textarea
					id="field-notes"
					rows="3"
					placeholder="What needs to be done, symptoms, parts to check…"
					bind:value={form.notes}
					class="w-full rounded-sm border border-input bg-background px-2.5 py-1.5 text-xs text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
				></textarea>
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
					{isSubmitting ? 'Saving…' : 'Save Record'}
				</button>
			</div>
		</form>
	</div>
</div>

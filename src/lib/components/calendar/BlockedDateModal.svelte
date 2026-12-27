<script lang="ts">
	import { addDays, todayISO } from '#lib/const/booking.ts';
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

	const tomorrowIso = addDays(todayISO(), 1);

	// Captured once at init, like BookingModal — the modal is remounted per open.
	// svelte-ignore state_referenced_locally
	let form = $state({
		vehicleId: vehicles[0]?.id ?? '',
		startDate: todayISO(),
		endDate: tomorrowIso,
		reason: ''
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
		formData.set('start_date', form.startDate);
		formData.set('end_date', form.endDate);
		formData.set('reason', form.reason);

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
		aria-label="Block dates"
	>
		<div class="flex items-center justify-between border-b px-4 py-3">
			<h3 class="font-heading text-sm font-semibold text-card-foreground">Block Dates</h3>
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
				<label class="mb-1 block text-[11px] font-medium text-foreground" for="block-vehicle">
					Vehicle *
				</label>
				<select
					id="block-vehicle"
					required
					bind:value={form.vehicleId}
					class="h-8 w-full rounded-sm border border-input bg-background px-2 text-xs text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
				>
					{#each vehicles as vehicle (vehicle.id)}
						<option value={vehicle.id}>{vehicle.name}</option>
					{/each}
				</select>
			</div>

			<div class="grid grid-cols-2 gap-2.5">
				<div>
					<label class="mb-1 block text-[11px] font-medium text-foreground" for="block-start">
						Start date *
					</label>
					<input
						id="block-start"
						required
						type="date"
						bind:value={form.startDate}
						class="h-8 w-full rounded-sm border border-input bg-background px-2.5 text-xs text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
					/>
				</div>
				<div>
					<label class="mb-1 block text-[11px] font-medium text-foreground" for="block-end">
						End date (back in service) *
					</label>
					<input
						id="block-end"
						required
						type="date"
						min={form.startDate || undefined}
						bind:value={form.endDate}
						class="h-8 w-full rounded-sm border border-input bg-background px-2.5 text-xs text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
					/>
				</div>
			</div>

			<div>
				<label class="mb-1 block text-[11px] font-medium text-foreground" for="block-reason">
					Reason (maintenance / repair)
				</label>
				<input
					id="block-reason"
					type="text"
					placeholder="e.g. Oil change, brake repair"
					bind:value={form.reason}
					class="h-8 w-full rounded-sm border border-input bg-background px-2.5 text-xs text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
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
					disabled={isSubmitting || !form.vehicleId}
					class="h-8 rounded-sm bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
				>
					{isSubmitting ? 'Saving…' : 'Block Dates'}
				</button>
			</div>
		</form>
	</div>
</div>

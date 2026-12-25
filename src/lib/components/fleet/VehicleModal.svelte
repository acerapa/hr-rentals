<script lang="ts">
	import {
		VehicleCategory,
		VehicleFuelType,
		VehicleStatus,
		VehicleTransmission
	} from '#lib/const/enum.ts';
	import { toLabel } from '#lib/const/format.ts';
	import type { VehicleRow } from '#lib/server/db/vehicles.schema.ts';
	import { fade } from 'svelte/transition';
	import XIcon from 'phosphor-svelte/lib/XIcon';

	let {
		vehicle,
		onClose,
		onSubmit
	}: {
		vehicle: VehicleRow | null;
		onClose: () => void;
		onSubmit: (formData: FormData) => Promise<boolean>;
	} = $props();

	const isEditing = $derived(vehicle !== null);

	// The modal is remounted for every open, so capturing `vehicle` once
	// at init is intentional — later prop changes must not rewrite edits.
	// svelte-ignore state_referenced_locally
	let form = $state({
		name: vehicle?.name ?? '',
		year: String(vehicle?.year ?? new Date().getFullYear()),
		plate_number: vehicle?.plateNumber ?? '',
		category: vehicle?.category ?? VehicleCategory.SEDAN,
		status: vehicle?.status ?? VehicleStatus.AVAILABLE,
		transmission: vehicle?.transmission ?? VehicleTransmission.AUTOMATIC,
		fuel_type: vehicle?.fuelType ?? VehicleFuelType.GASOLINE,
		daily_rate: vehicle ? String(vehicle.dailyRate) : '',
		odometer: vehicle ? String(vehicle.odometer) : '',
		vin: vehicle?.vin ?? ''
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
		if (vehicle) {
			formData.set('id', vehicle.id);
		}
		formData.set('name', form.name);
		formData.set('year', form.year);
		formData.set('plate_number', form.plate_number);
		formData.set('category', form.category);
		formData.set('status', form.status);
		formData.set('transmission', form.transmission);
		formData.set('fuel_type', form.fuel_type);
		formData.set('daily_rate', form.daily_rate);
		formData.set('odometer', form.odometer);
		formData.set('vin', form.vin);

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
		aria-label={isEditing ? 'Edit vehicle' : 'Add vehicle'}
	>
		<div class="flex items-center justify-between border-b px-4 py-3">
			<h3 class="font-heading text-sm font-semibold text-card-foreground">
				{isEditing ? 'Edit Vehicle' : 'Add Vehicle'}
			</h3>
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
				<label class="mb-1 block text-[11px] font-medium text-foreground" for="field-name">
					Make & Model *
				</label>
				<input
					id="field-name"
					required
					type="text"
					placeholder="e.g. Toyota Vios 1.3 XLE"
					bind:value={form.name}
					class="h-8 w-full rounded-sm border border-input bg-background px-2.5 text-xs text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
				/>
			</div>

			<div class="grid grid-cols-3 gap-2.5">
				<div>
					<label class="mb-1 block text-[11px] font-medium text-foreground" for="field-year">
						Year *
					</label>
					<input
						id="field-year"
						required
						type="number"
						min="1900"
						max="2100"
						placeholder="2025"
						bind:value={form.year}
						class="h-8 w-full rounded-sm border border-input bg-background px-2.5 text-xs text-foreground tabular-nums focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
					/>
				</div>
				<div class="col-span-2">
					<label class="mb-1 block text-[11px] font-medium text-foreground" for="field-plate">
						Plate Number *
					</label>
					<input
						id="field-plate"
						required
						type="text"
						placeholder="e.g. NGA-4821"
						bind:value={form.plate_number}
						class="h-8 w-full rounded-sm border border-input bg-background px-2.5 font-mono text-xs text-foreground uppercase tabular-nums focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
					/>
				</div>
			</div>

			<div class="grid grid-cols-2 gap-2.5">
				<div>
					<label class="mb-1 block text-[11px] font-medium text-foreground" for="field-category">
						Category *
					</label>
					<select
						id="field-category"
						bind:value={form.category}
						class="h-8 w-full rounded-sm border border-input bg-background px-2 text-xs text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
					>
						{#each Object.values(VehicleCategory) as category (category)}
							<option value={category}>{toLabel(category)}</option>
						{/each}
					</select>
				</div>
				<div>
					<label class="mb-1 block text-[11px] font-medium text-foreground" for="field-status">
						Status *
					</label>
					<select
						id="field-status"
						bind:value={form.status}
						class="h-8 w-full rounded-sm border border-input bg-background px-2 text-xs text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
					>
						<option value={VehicleStatus.AVAILABLE}>Available</option>
						<option value={VehicleStatus.RENTED}>Rented</option>
						<option value={VehicleStatus.MAINTENANCE}>Maintenance</option>
					</select>
				</div>
			</div>

			<div class="grid grid-cols-2 gap-2.5">
				<div>
					<label
						class="mb-1 block text-[11px] font-medium text-foreground"
						for="field-transmission"
					>
						Transmission
					</label>
					<select
						id="field-transmission"
						bind:value={form.transmission}
						class="h-8 w-full rounded-sm border border-input bg-background px-2 text-xs text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
					>
						{#each Object.values(VehicleTransmission) as transmission (transmission)}
							<option value={transmission}>{toLabel(transmission)}</option>
						{/each}
					</select>
				</div>
				<div>
					<label class="mb-1 block text-[11px] font-medium text-foreground" for="field-fuel">
						Fuel Type
					</label>
					<select
						id="field-fuel"
						bind:value={form.fuel_type}
						class="h-8 w-full rounded-sm border border-input bg-background px-2 text-xs text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
					>
						{#each Object.values(VehicleFuelType) as fuelType (fuelType)}
							<option value={fuelType}>{toLabel(fuelType)}</option>
						{/each}
					</select>
				</div>
			</div>

			<div class="grid grid-cols-2 gap-2.5">
				<div>
					<label class="mb-1 block text-[11px] font-medium text-foreground" for="field-rate">
						Daily Rate (₱) *
					</label>
					<input
						id="field-rate"
						required
						type="number"
						min="0"
						placeholder="2200"
						bind:value={form.daily_rate}
						class="h-8 w-full rounded-sm border border-input bg-background px-2.5 text-xs text-foreground tabular-nums focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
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
						placeholder="14200"
						bind:value={form.odometer}
						class="h-8 w-full rounded-sm border border-input bg-background px-2.5 text-xs text-foreground tabular-nums focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
					/>
				</div>
			</div>

			<div>
				<label class="mb-1 block text-[11px] font-medium text-foreground" for="field-vin">
					VIN / Chassis Number
				</label>
				<input
					id="field-vin"
					type="text"
					placeholder="e.g. MR053HY9301234567"
					bind:value={form.vin}
					class="h-8 w-full rounded-sm border border-input bg-background px-2.5 font-mono text-xs text-foreground uppercase tabular-nums focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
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
					{isSubmitting ? 'Saving…' : 'Save Vehicle'}
				</button>
			</div>
		</form>
	</div>
</div>

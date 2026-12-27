<script lang="ts">
	import { addDays, dayOf, nowMinute, rentalDays, todayISO } from '#lib/const/booking.ts';
	import { formatPeso } from '#lib/const/format.ts';
	import type { VehicleRow } from '#lib/server/db/vehicles.schema.ts';
	import { fade } from 'svelte/transition';
	import XIcon from 'phosphor-svelte/lib/XIcon';

	let {
		customers,
		vehicles,
		defaultStartDate,
		editing,
		onClose,
		onSubmit
	}: {
		// The picker only needs identity fields — keep the prop minimal so any
		// customer query shape (with or without counts) is assignable.
		customers: { id: string; name: string }[];
		vehicles: VehicleRow[];
		// Pre-fills the start when opened from a calendar day click.
		defaultStartDate?: string;
		// When set, the modal edits this booking instead of creating one.
		editing?: {
			id: string;
			customerId: string;
			vehicleName: string;
			startAt: string;
			endAt: string;
			notes: string;
		} | null;
		onClose: () => void;
		onSubmit: (formData: FormData) => Promise<boolean>;
	} = $props();

	const isEditing = $derived(Boolean(editing));

	// A calendar day click pre-fills a 09:00 pickup — or the current minute for
	// today — with the return 24h later. The modal is remounted for every
	// open, so capturing the prop once at init is intentional.
	// svelte-ignore state_referenced_locally
	const prefilledStart = defaultStartDate
		? defaultStartDate === todayISO()
			? nowMinute()
			: `${defaultStartDate}T09:00`
		: '';
	const prefilledEnd = prefilledStart
		? `${addDays(dayOf(prefilledStart), 1)}${prefilledStart.slice(10)}`
		: '';

	// Mirrors the server rule: a new booking (or an edit of a future booking)
	// can't start before now; an already-started booking may keep its start.
	const earliestStart = $derived(
		!editing || editing.startAt.slice(0, 16) >= nowMinute()
			? nowMinute()
			: editing.startAt.slice(0, 16)
	);

	// The modal is remounted for every open, so capturing `customers` once
	// at init is intentional — later prop changes must not rewrite edits.
	// svelte-ignore state_referenced_locally
	let form = $state({
		customerMode: (editing ? true : customers.length > 0) ? 'existing' : 'new',
		customerId: editing?.customerId ?? customers[0]?.id ?? '',
		customerName: '',
		customerEmail: '',
		customerPhone: '',
		vehicleIds: [] as string[],
		startAt: editing?.startAt ?? prefilledStart,
		endAt: editing?.endAt ?? prefilledEnd,
		notes: editing?.notes ?? ''
	});

	let isSubmitting = $state(false);

	const selectedVehicles = $derived(
		vehicles.filter((vehicle) => form.vehicleIds.includes(vehicle.id))
	);

	// Mirrors the server's billing (rentalDays) so the estimate matches what
	// save will compute; shows one day while the range is incomplete.
	const estimatedDays = $derived(
		form.startAt && form.endAt && form.endAt > form.startAt
			? rentalDays(form.startAt, form.endAt)
			: 1
	);

	const estimatedTotal = $derived(
		selectedVehicles.reduce((sum, vehicle) => sum + vehicle.dailyRate, 0) * estimatedDays
	);

	function toggleVehicle(vehicleId: string) {
		form.vehicleIds = form.vehicleIds.includes(vehicleId)
			? form.vehicleIds.filter((id) => id !== vehicleId)
			: [...form.vehicleIds, vehicleId];
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			onClose();
		}
	}

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		if (isSubmitting) return;
		const formData = new FormData();
		if (isEditing && editing) {
			formData.set('id', editing.id);
		}
		if (form.customerMode === 'existing') {
			formData.set('customer_id', form.customerId);
		} else {
			formData.set('customer_name', form.customerName);
			formData.set('customer_email', form.customerEmail);
			formData.set('customer_phone', form.customerPhone);
		}
		if (!isEditing) {
			formData.set('vehicle_ids', form.vehicleIds.join(','));
		}
		formData.set('start_at', form.startAt);
		formData.set('end_at', form.endAt);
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
		class="relative z-10 w-full max-w-lg overflow-hidden rounded-lg border bg-card shadow-2xl"
		role="dialog"
		aria-label={isEditing ? 'Edit booking' : 'New booking'}
	>
		<div class="flex items-center justify-between border-b px-4 py-3">
			<h3 class="font-heading text-sm font-semibold text-card-foreground">
				{isEditing ? 'Edit Booking' : 'New Booking'}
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
				<span class="mb-1 block text-[11px] font-medium text-foreground">Customer *</span>
				<div class="mb-2 inline-flex items-center gap-1">
					{#each ['existing', 'new'] as const as mode (mode)}
						<button
							type="button"
							disabled={mode === 'existing' && customers.length === 0}
							class={form.customerMode === mode
								? 'h-7 rounded-sm border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground'
								: 'h-7 rounded-sm border bg-background px-2.5 text-[11px] font-medium text-foreground hover:bg-accent disabled:opacity-50'}
							onclick={() => (form.customerMode = mode)}
						>
							{mode === 'existing' ? 'Existing customer' : 'New customer'}
						</button>
					{/each}
				</div>

				{#if form.customerMode === 'existing'}
					<select
						bind:value={form.customerId}
						required
						class="h-8 w-full rounded-sm border border-input bg-background px-2 text-xs text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
						aria-label="Customer"
					>
						{#each customers as customer (customer.id)}
							<option value={customer.id}>{customer.name}</option>
						{/each}
					</select>
				{:else}
					<div class="space-y-2">
						<input
							required
							type="text"
							placeholder="Customer name *"
							bind:value={form.customerName}
							class="h-8 w-full rounded-sm border border-input bg-background px-2.5 text-xs text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
						/>
						<div class="grid grid-cols-2 gap-2">
							<input
								type="email"
								placeholder="Email"
								bind:value={form.customerEmail}
								class="h-8 w-full rounded-sm border border-input bg-background px-2.5 text-xs text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
							/>
							<input
								type="tel"
								placeholder="Phone"
								bind:value={form.customerPhone}
								class="h-8 w-full rounded-sm border border-input bg-background px-2.5 text-xs text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
							/>
						</div>
					</div>
				{/if}
			</div>

			<div>
				<span class="mb-1 block text-[11px] font-medium text-foreground">
					{isEditing ? 'Vehicle' : `Vehicles * (${form.vehicleIds.length} selected)`}
				</span>
				{#if isEditing && editing}
					<p class="rounded-sm border bg-muted/50 px-2.5 py-2 text-xs text-foreground">
						{editing.vehicleName}
						<span class="ml-1 text-[10px] text-muted-foreground">(vehicles can't be changed)</span>
					</p>
				{:else}
					<div class="max-h-40 space-y-1 overflow-y-auto rounded-sm border bg-background p-2">
						{#each vehicles as vehicle (vehicle.id)}
							<label
								class="flex cursor-pointer items-center gap-2 rounded-sm px-1.5 py-1 text-xs hover:bg-accent"
							>
								<input
									type="checkbox"
									checked={form.vehicleIds.includes(vehicle.id)}
									onchange={() => toggleVehicle(vehicle.id)}
									class="h-3.5 w-3.5 rounded-sm border-input"
								/>
								<span class="flex-1 text-foreground">{vehicle.name}</span>
								<span class="font-mono text-[10px] text-muted-foreground tabular-nums">
									{vehicle.plateNumber}
								</span>
								<span class="text-[10px] text-muted-foreground tabular-nums">
									{formatPeso(vehicle.dailyRate)}/day
								</span>
							</label>
						{/each}
					</div>
				{/if}
			</div>

			<div class="grid grid-cols-2 gap-2.5">
				<div>
					<label class="mb-1 block text-[11px] font-medium text-foreground" for="field-start">
						Starts *
					</label>
					<input
						id="field-start"
						required
						type="datetime-local"
						min={earliestStart}
						bind:value={form.startAt}
						class="h-8 w-full rounded-sm border border-input bg-background px-2.5 text-xs text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
					/>
				</div>
				<div>
					<label class="mb-1 block text-[11px] font-medium text-foreground" for="field-end">
						Ends (return) *
					</label>
					<input
						id="field-end"
						required
						type="datetime-local"
						min={form.startAt || undefined}
						bind:value={form.endAt}
						class="h-8 w-full rounded-sm border border-input bg-background px-2.5 text-xs text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
					/>
				</div>
			</div>

			<div>
				<label class="mb-1 block text-[11px] font-medium text-foreground" for="field-notes">
					Notes
				</label>
				<textarea
					id="field-notes"
					rows="2"
					bind:value={form.notes}
					class="w-full rounded-sm border border-input bg-background px-2.5 py-1.5 text-xs text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
				></textarea>
			</div>

			{#if !isEditing && selectedVehicles.length > 0}
				<p class="rounded-sm border bg-muted/50 px-2.5 py-2 text-[11px] text-muted-foreground">
					Estimated total ({estimatedDays} day{estimatedDays === 1 ? '' : 's'} per vehicle):
					<span class="font-semibold text-foreground tabular-nums">
						{formatPeso(estimatedTotal)}
					</span>
					— final total is computed from the range on save.
				</p>
			{/if}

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
					disabled={isSubmitting || (!isEditing && form.vehicleIds.length === 0)}
					class="h-8 rounded-sm bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
				>
					{isSubmitting ? 'Saving…' : isEditing ? 'Save Changes' : 'Create Booking'}
				</button>
			</div>
		</form>
	</div>
</div>

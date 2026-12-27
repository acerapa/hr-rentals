<script lang="ts">
	import type { CustomerWithCount } from '#lib/const/customer.ts';
	import { fade } from 'svelte/transition';
	import XIcon from 'phosphor-svelte/lib/XIcon';

	let {
		customer,
		onClose,
		onSubmit
	}: {
		customer: CustomerWithCount | null;
		onClose: () => void;
		onSubmit: (formData: FormData) => Promise<boolean>;
	} = $props();

	const isEditing = $derived(customer !== null);

	// The modal is remounted for every open, so capturing `customer` once
	// at init is intentional — later prop changes must not rewrite edits.
	// svelte-ignore state_referenced_locally
	let form = $state({
		name: customer?.name ?? '',
		email: customer?.email ?? '',
		phone: customer?.phone ?? '',
		notes: customer?.notes ?? ''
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
		if (customer) {
			formData.set('id', customer.id);
		}
		formData.set('name', form.name);
		formData.set('email', form.email);
		formData.set('phone', form.phone);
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
		aria-label={isEditing ? 'Edit customer' : 'Add customer'}
	>
		<div class="flex items-center justify-between border-b px-4 py-3">
			<h3 class="font-heading text-sm font-semibold text-card-foreground">
				{isEditing ? 'Edit Customer' : 'Add Customer'}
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
					Full Name *
				</label>
				<input
					id="field-name"
					required
					type="text"
					placeholder="e.g. Juan Dela Cruz"
					bind:value={form.name}
					class="h-8 w-full rounded-sm border border-input bg-background px-2.5 text-xs text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
				/>
			</div>

			<div class="grid grid-cols-2 gap-2.5">
				<div>
					<label class="mb-1 block text-[11px] font-medium text-foreground" for="field-email">
						Email
					</label>
					<input
						id="field-email"
						type="email"
						placeholder="e.g. juan@example.com"
						bind:value={form.email}
						class="h-8 w-full rounded-sm border border-input bg-background px-2.5 text-xs text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
					/>
				</div>
				<div>
					<label class="mb-1 block text-[11px] font-medium text-foreground" for="field-phone">
						Phone
					</label>
					<input
						id="field-phone"
						type="tel"
						placeholder="e.g. 0917 123 4567"
						bind:value={form.phone}
						class="h-8 w-full rounded-sm border border-input bg-background px-2.5 text-xs text-foreground tabular-nums focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
					/>
				</div>
			</div>

			<div>
				<label class="mb-1 block text-[11px] font-medium text-foreground" for="field-notes">
					Notes
				</label>
				<textarea
					id="field-notes"
					rows="3"
					placeholder="Preferences, license details, corporate account info…"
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
					{isSubmitting ? 'Saving…' : isEditing ? 'Save Changes' : 'Add Customer'}
				</button>
			</div>
		</form>
	</div>
</div>

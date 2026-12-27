<script lang="ts">
	import CustomerDrawer from '#lib/components/customers/CustomerDrawer.svelte';
	import CustomerModal from '#lib/components/customers/CustomerModal.svelte';
	import CustomerTable from '#lib/components/customers/CustomerTable.svelte';
	import DeleteCustomerModal from '#lib/components/customers/DeleteCustomerModal.svelte';
	import type { BookingStatus } from '#lib/const/enum.ts';
	import { toast } from '#lib/hooks/toast.svelte.ts';
	import { deserialize } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import MagnifyingGlassIcon from 'phosphor-svelte/lib/MagnifyingGlassIcon';
	import UserPlusIcon from 'phosphor-svelte/lib/UserPlusIcon';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const customers = $derived(data.customers);

	let search = $state('');
	let isAddOpen = $state(false);
	let selectedCustomerId = $state<string | null>(null);
	let editingCustomerId = $state<string | null>(null);
	let deleteTargetId = $state<string | null>(null);
	type ActionFailure = { message?: string };

	type CustomerBookingRow = {
		id: string;
		startDate: string;
		endDate: string;
		status: BookingStatus;
		totalAmount: number;
		vehicle: { name: string; plateNumber: string } | null;
	};
	let selectedBookings = $state<CustomerBookingRow[]>([]);

	const filteredCustomers = $derived.by(() => {
		const query = search.trim().toLowerCase();
		if (!query) return customers;
		return customers.filter(
			(customer) =>
				customer.name.toLowerCase().includes(query) ||
				(customer.email ?? '').toLowerCase().includes(query) ||
				(customer.phone ?? '').includes(query)
		);
	});

	const selectedCustomer = $derived(
		customers.find((customer) => customer.id === selectedCustomerId) ?? null
	);
	const editingCustomer = $derived(
		customers.find((customer) => customer.id === editingCustomerId) ?? null
	);
	const deleteTarget = $derived(
		customers.find((customer) => customer.id === deleteTargetId) ?? null
	);

	async function postAction(action: string, formData: FormData): Promise<boolean> {
		const response = await fetch(`/customers/?/${action}`, { method: 'POST', body: formData });
		// Action responses are SvelteKit envelopes; deserialize recovers the
		// action data so failure payloads carry the server's message.
		const result = deserialize(await response.text());
		if (result.type === 'failure') {
			const failure = result.data as ActionFailure | null;
			toast.show(failure?.message ?? 'Something went wrong');
			return false;
		}
		await invalidateAll();
		return true;
	}

	async function fetchCustomerBookings(
		customerId: string
	): Promise<{ bookings: CustomerBookingRow[] }> {
		const formData = new FormData();
		formData.set('id', customerId);
		const response = await fetch(`/customers/?/getBookings`, { method: 'POST', body: formData });
		const result = deserialize(await response.text());
		if (result.type !== 'success') return { bookings: [] };
		return result.data as { bookings: CustomerBookingRow[] };
	}

	async function submitCustomer(formData: FormData): Promise<boolean> {
		const isEditing = formData.has('id');
		const wasSaved = await postAction(isEditing ? 'update' : 'create', formData);
		if (wasSaved) {
			const name = formData.get('name');
			toast.show(
				typeof name === 'string' && name !== ''
					? isEditing
						? `Updated ${name}`
						: `Added ${name}`
					: 'Customer saved'
			);
		}
		return wasSaved;
	}

	async function openInspect(id: string) {
		selectedCustomerId = id;
		selectedBookings = [];
		const result = await fetchCustomerBookings(id);
		if (selectedCustomerId === id) {
			selectedBookings = result.bookings;
		}
	}

	async function confirmDelete() {
		if (!deleteTarget) return;
		// Capture before the action: invalidateAll() re-derives `customers`
		// without the deleted row, which would null out `deleteTarget`.
		const { id, name } = deleteTarget;
		const formData = new FormData();
		formData.set('id', id);
		const wasRemoved = await postAction('delete', formData);
		if (!wasRemoved) return;
		if (selectedCustomerId === id) {
			selectedCustomerId = null;
		}
		toast.show(`Removed ${name}`);
		deleteTargetId = null;
	}
</script>

<section class="space-y-4">
	<div class="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
		<div>
			<h1 class="font-heading text-lg font-semibold tracking-tight text-foreground">Customers</h1>
			<p class="text-xs text-muted-foreground">
				Renters and their booking history — customers are also created inline when booking.
			</p>
		</div>
		<button
			type="button"
			class="inline-flex h-8 items-center gap-1.5 rounded-sm bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
			onclick={() => (isAddOpen = true)}
		>
			<UserPlusIcon class="h-3.5 w-3.5" />
			New Customer
		</button>
	</div>

	<div class="relative max-w-xs">
		<MagnifyingGlassIcon
			class="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
		/>
		<input
			type="search"
			placeholder="Search by name, email, or phone…"
			bind:value={search}
			class="h-8 w-full rounded-sm border border-input bg-background pr-2.5 pl-8 text-xs text-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
			aria-label="Search customers"
		/>
	</div>

	{#if filteredCustomers.length === 0}
		<div class="rounded-md border bg-card p-10 text-center">
			<div
				class="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-md bg-muted text-muted-foreground"
			>
				<MagnifyingGlassIcon class="h-5 w-5" />
			</div>
			<h3 class="font-heading text-sm font-semibold text-foreground">No matching customers</h3>
			<p class="mt-1 text-xs text-muted-foreground">Try a different search, or add a customer.</p>
			{#if search}
				<button
					type="button"
					class="mt-4 h-8 rounded-sm border bg-secondary px-3 text-xs font-medium text-secondary-foreground transition-colors hover:bg-accent"
					onclick={() => (search = '')}
				>
					Clear search
				</button>
			{/if}
		</div>
	{:else}
		<CustomerTable
			customers={filteredCustomers}
			onInspect={openInspect}
			onEdit={(id: string) => {
				selectedCustomerId = null;
				editingCustomerId = id;
			}}
			onDelete={(id: string) => (deleteTargetId = id)}
		/>
	{/if}

	<div class="flex items-center justify-between px-0.5 text-[11px] text-muted-foreground">
		<span class="tabular-nums">
			Showing {filteredCustomers.length} of {customers.length} customers
		</span>
		<span>Click any row to inspect details and rental history</span>
	</div>
</section>

{#if isAddOpen}
	<CustomerModal customer={null} onClose={() => (isAddOpen = false)} onSubmit={submitCustomer} />
{/if}

{#if editingCustomer}
	<CustomerModal
		customer={editingCustomer}
		onClose={() => (editingCustomerId = null)}
		onSubmit={submitCustomer}
	/>
{/if}

{#if selectedCustomer}
	<CustomerDrawer
		customer={selectedCustomer}
		bookings={selectedBookings}
		onClose={() => (selectedCustomerId = null)}
		onEdit={() => {
			const id = selectedCustomer.id;
			selectedCustomerId = null;
			editingCustomerId = id;
		}}
		onDelete={() => (deleteTargetId = selectedCustomer.id)}
	/>
{/if}

{#if deleteTarget}
	<DeleteCustomerModal
		customer={deleteTarget}
		onCancel={() => (deleteTargetId = null)}
		onConfirm={confirmDelete}
	/>
{/if}

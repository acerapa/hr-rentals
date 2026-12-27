<script lang="ts">
	import DeleteConfirmModal from '#lib/components/fleet/DeleteConfirmModal.svelte';
	import FleetKpiStrip from '#lib/components/fleet/FleetKpiStrip.svelte';
	import FleetToolbar from '#lib/components/fleet/FleetToolbar.svelte';
	import VehicleDrawer from '#lib/components/fleet/VehicleDrawer.svelte';
	import VehicleGrid from '#lib/components/fleet/VehicleGrid.svelte';
	import VehicleModal from '#lib/components/fleet/VehicleModal.svelte';
	import VehicleTable from '#lib/components/fleet/VehicleTable.svelte';
	import { VehicleCategory, VehicleStatus } from '#lib/const/enum.ts';
	import { countFleetStatuses, type FleetStatusFilter } from '#lib/const/fleet.ts';
	import { toLabel } from '#lib/const/format.ts';
	import { fleetUi } from '#lib/hooks/fleet-ui.svelte.ts';
	import { toast } from '#lib/hooks/toast.svelte.ts';
	import MagnifyingGlassIcon from 'phosphor-svelte/lib/MagnifyingGlassIcon';
	import { invalidateAll } from '$app/navigation';
	import type { PageProps } from './$types';

	type ActionFailure = { message?: string };

	let { data }: PageProps = $props();

	const vehicles = $derived(data.vehicles);

	let statusFilter = $state<FleetStatusFilter>('All');
	let categoryFilter = $state<'All' | VehicleCategory>('All');
	let viewMode = $state<'table' | 'grid'>('table');
	let selectedVehicleId = $state<string | null>(null);
	let editingVehicleId = $state<string | null>(null);
	let deleteTargetId = $state<string | null>(null);

	const counts = $derived(countFleetStatuses(vehicles));

	const filteredVehicles = $derived.by(() => {
		const query = fleetUi.search.trim().toLowerCase();
		return vehicles.filter((vehicle) => {
			const matchesStatus = statusFilter === 'All' || vehicle.status === statusFilter;
			const matchesCategory = categoryFilter === 'All' || vehicle.category === categoryFilter;
			const matchesQuery =
				!query ||
				vehicle.name.toLowerCase().includes(query) ||
				vehicle.plateNumber.toLowerCase().includes(query) ||
				vehicle.category.includes(query) ||
				(vehicle.vin ?? '').toLowerCase().includes(query) ||
				String(vehicle.year ?? '').includes(query);
			return matchesStatus && matchesCategory && matchesQuery;
		});
	});

	const selectedVehicle = $derived(
		vehicles.find((vehicle) => vehicle.id === selectedVehicleId) ?? null
	);
	const selectedVehicleMaintenance = $derived(
		data.maintenanceRecords
			? data.maintenanceRecords.filter((record) => record.vehicleId === selectedVehicle?.id)
			: []
	);
	const editingVehicle = $derived(
		vehicles.find((vehicle) => vehicle.id === editingVehicleId) ?? null
	);
	const deleteTarget = $derived(vehicles.find((vehicle) => vehicle.id === deleteTargetId) ?? null);
	const isModalOpen = $derived(fleetUi.isAddVehicleOpen || editingVehicleId !== null);

	async function postAction(action: string, formData: FormData): Promise<boolean> {
		const response = await fetch(`/?/${action}`, { method: 'POST', body: formData });
		if (!response.ok) {
			const failure = (await response.json().catch(() => null)) as ActionFailure | null;
			toast.show(failure?.message ?? 'Something went wrong');
			return false;
		}
		await invalidateAll();
		return true;
	}

	async function submitVehicle(formData: FormData): Promise<boolean> {
		const isEditing = formData.has('id');
		const action = isEditing ? 'update' : 'create';
		const wasSaved = await postAction(action, formData);
		if (wasSaved) {
			const submittedName = formData.get('name');
			const name =
				typeof submittedName === 'string' && submittedName !== '' ? submittedName : 'Vehicle';
			toast.show(isEditing ? `Updated ${name}` : `Added ${name} to fleet`);
		}
		return wasSaved;
	}

	async function setStatus(status: VehicleStatus) {
		if (!selectedVehicle) return;
		const formData = new FormData();
		formData.set('id', selectedVehicle.id);
		formData.set('status', status);
		const wasSaved = await postAction('setStatus', formData);
		if (wasSaved) {
			toast.show(`${selectedVehicle.name} marked as ${toLabel(status)}`);
		}
	}

	function openEditModal(id: string) {
		selectedVehicleId = null;
		editingVehicleId = id;
	}

	function handleStatusSelect(status: FleetStatusFilter) {
		statusFilter = status;
	}

	function handleInspect(id: string) {
		selectedVehicleId = id;
	}

	function handleDeleteRequest(id: string) {
		deleteTargetId = id;
	}

	function closeModal() {
		fleetUi.closeAddVehicle();
		editingVehicleId = null;
	}

	async function confirmDelete() {
		if (!deleteTarget) return;
		const formData = new FormData();
		formData.set('id', deleteTarget.id);
		const wasRemoved = await postAction('delete', formData);
		if (!wasRemoved) return;
		if (selectedVehicleId === deleteTarget.id) {
			selectedVehicleId = null;
		}
		toast.show(`Removed ${deleteTarget.name}`);
		deleteTargetId = null;
	}

	function clearFilters() {
		statusFilter = 'All';
		categoryFilter = 'All';
		fleetUi.clearSearch();
	}
</script>

<section class="space-y-4">
	<div class="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
		<div>
			<h1 class="font-heading text-lg font-semibold tracking-tight text-foreground">
				Fleet Management
			</h1>
			<p class="text-xs text-muted-foreground">
				High-density operational view for vehicle status, daily rates, and dispatch readiness.
			</p>
		</div>
		<div class="flex items-center gap-1.5 text-[11px] text-muted-foreground">
			<span class="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
			<span class="tabular-nums">{counts.total} units synced</span>
		</div>
	</div>

	<FleetKpiStrip {counts} activeStatus={statusFilter} onSelect={handleStatusSelect} />

	<FleetToolbar bind:statusFilter bind:categoryFilter bind:viewMode {counts} />

	{#if filteredVehicles.length === 0}
		<div class="rounded-md border bg-card p-10 text-center">
			<div
				class="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-md bg-muted text-muted-foreground"
			>
				<MagnifyingGlassIcon class="h-5 w-5" />
			</div>
			<h3 class="font-heading text-sm font-semibold text-foreground">No matching vehicles</h3>
			<p class="mt-1 text-xs text-muted-foreground">
				Adjust your search, status pill, or category filter.
			</p>
			<button
				type="button"
				class="mt-4 h-8 rounded-sm border bg-secondary px-3 text-xs font-medium text-secondary-foreground transition-colors hover:bg-accent"
				onclick={clearFilters}
			>
				Clear filters
			</button>
		</div>
	{:else if viewMode === 'table'}
		<VehicleTable
			vehicles={filteredVehicles}
			onInspect={handleInspect}
			onEdit={openEditModal}
			onDelete={handleDeleteRequest}
		/>
	{:else}
		<VehicleGrid
			vehicles={filteredVehicles}
			onInspect={handleInspect}
			onEdit={openEditModal}
			onDelete={handleDeleteRequest}
		/>
	{/if}

	<div class="flex items-center justify-between px-0.5 text-[11px] text-muted-foreground">
		<span class="tabular-nums">
			Showing {filteredVehicles.length} of {vehicles.length} vehicles
		</span>
		<span>Click any row or card to inspect details & update status</span>
	</div>
</section>

{#if isModalOpen}
	<VehicleModal vehicle={editingVehicle} onClose={closeModal} onSubmit={submitVehicle} />
{/if}

{#if selectedVehicle}
	<VehicleDrawer
		vehicle={selectedVehicle}
		maintenanceRecords={selectedVehicleMaintenance}
		onClose={() => (selectedVehicleId = null)}
		onSetStatus={setStatus}
		onEdit={() => openEditModal(selectedVehicle.id)}
		onDelete={() => (deleteTargetId = selectedVehicle.id)}
	/>
{/if}

{#if deleteTarget}
	<DeleteConfirmModal
		vehicle={deleteTarget}
		onCancel={() => (deleteTargetId = null)}
		onConfirm={confirmDelete}
	/>
{/if}

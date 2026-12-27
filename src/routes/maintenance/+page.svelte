<script lang="ts">
	import CompleteMaintenanceModal from '#lib/components/maintenance/CompleteMaintenanceModal.svelte';
	import MaintenanceDrawer from '#lib/components/maintenance/MaintenanceDrawer.svelte';
	import MaintenanceModal from '#lib/components/maintenance/MaintenanceModal.svelte';
	import MaintenanceTable from '#lib/components/maintenance/MaintenanceTable.svelte';
	import { MaintenanceStatus } from '#lib/const/enum.ts';
	import type { MaintenanceStatusFilter, MaintenanceWithVehicle } from '#lib/const/maintenance.ts';
	import { toLabel } from '#lib/const/format.ts';
	import { toast } from '#lib/hooks/toast.svelte.ts';
	import { deserialize } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import WrenchIcon from 'phosphor-svelte/lib/WrenchIcon';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const records = $derived(data.records as MaintenanceWithVehicle[]);

	let statusFilter = $state<MaintenanceStatusFilter>('All');
	let selectedRecordId = $state<string | null>(null);
	let isLogOpen = $state(false);
	let completeTargetId = $state<string | null>(null);

	const filteredRecords = $derived(
		statusFilter === 'All' ? records : records.filter((r) => r.status === statusFilter)
	);

	const selectedRecord = $derived(records.find((record) => record.id === selectedRecordId) ?? null);
	const completeTarget = $derived(records.find((record) => record.id === completeTargetId) ?? null);

	const statusOptions: MaintenanceStatusFilter[] = [
		'All',
		MaintenanceStatus.SCHEDULED,
		MaintenanceStatus.IN_PROGRESS,
		MaintenanceStatus.COMPLETED,
		MaintenanceStatus.CANCELLED
	];

	type ActionFailure = { message?: string };

	async function postAction(action: string, formData: FormData): Promise<boolean> {
		const response = await fetch(`/maintenance/?/${action}`, { method: 'POST', body: formData });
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

	async function submitRecord(formData: FormData): Promise<boolean> {
		const wasSaved = await postAction('create', formData);
		if (wasSaved) {
			toast.show('Maintenance logged');
		}
		return wasSaved;
	}

	async function submitCompletion(formData: FormData): Promise<boolean> {
		const wasSaved = await postAction('complete', formData);
		if (wasSaved) {
			toast.show('Work completed');
			if (selectedRecordId === completeTargetId) {
				selectedRecordId = null;
			}
		}
		return wasSaved;
	}

	async function runRecordAction(action: 'start' | 'cancel') {
		if (!selectedRecord) return;
		const formData = new FormData();
		formData.set('id', selectedRecord.id);
		const wasDone = await postAction(action, formData);
		if (wasDone) {
			toast.show(action === 'start' ? 'Work started' : 'Maintenance cancelled');
			if (action === 'cancel') {
				selectedRecordId = null;
			}
		}
	}
</script>

<section class="space-y-4">
	<div class="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
		<div>
			<h1 class="font-heading text-lg font-semibold tracking-tight text-foreground">Maintenance</h1>
			<p class="text-xs text-muted-foreground">
				Service records and vehicle health — in-progress work takes the vehicle out of rotation.
			</p>
		</div>
		<button
			type="button"
			class="inline-flex h-8 items-center gap-1.5 rounded-sm bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
			onclick={() => (isLogOpen = true)}
		>
			<WrenchIcon class="h-3.5 w-3.5" />
			Log Maintenance
		</button>
	</div>

	<div class="flex flex-wrap items-center gap-1">
		{#each statusOptions as option (option)}
			<button
				type="button"
				class={statusFilter === option
					? 'h-7 rounded-sm border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground'
					: 'h-7 rounded-sm border bg-background px-2.5 text-[11px] font-medium text-foreground hover:bg-accent'}
				onclick={() => (statusFilter = option)}
			>
				{option === 'All' ? 'All' : toLabel(option)}
				<span class="ml-1 tabular-nums opacity-70">
					{option === 'All' ? records.length : records.filter((r) => r.status === option).length}
				</span>
			</button>
		{/each}
	</div>

	<MaintenanceTable records={filteredRecords} onInspect={(id: string) => (selectedRecordId = id)} />

	<div class="flex items-center justify-between px-0.5 text-[11px] text-muted-foreground">
		<span class="tabular-nums">
			Showing {filteredRecords.length} of {records.length} records
		</span>
		<span>Click any row to inspect and manage the record lifecycle</span>
	</div>
</section>

{#if isLogOpen}
	<MaintenanceModal
		vehicles={data.vehicles}
		onClose={() => (isLogOpen = false)}
		onSubmit={submitRecord}
	/>
{/if}

{#if selectedRecord}
	<MaintenanceDrawer
		record={selectedRecord}
		onClose={() => (selectedRecordId = null)}
		onStart={() => runRecordAction('start')}
		onOpenComplete={() => (completeTargetId = selectedRecord.id)}
		onCancel={() => runRecordAction('cancel')}
	/>
{/if}

{#if completeTarget}
	<CompleteMaintenanceModal
		record={completeTarget}
		onClose={() => (completeTargetId = null)}
		onSubmit={submitCompletion}
	/>
{/if}

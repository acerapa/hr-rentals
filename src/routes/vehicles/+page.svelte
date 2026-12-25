<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Table, TableCell, TableRow } from '#lib/components/ui/table/index.ts';
	import TableBody from '#lib/components/ui/table/table-body.svelte';
	import TableHead from '#lib/components/ui/table/table-head.svelte';
	import TableHeader from '#lib/components/ui/table/table-header.svelte';
	import type { PageProps } from './$types';

	const { data }: PageProps = $props();
	const vehicles = $derived(data.vehicles);
</script>

<section class="flex flex-col gap-4">
	<Button href="/vehicles/form" class="self-start">Add Vehicle</Button>
	<Table>
		<TableHeader>
			<TableRow>
				<TableHead>Brand</TableHead>
				<TableHead>Model</TableHead>
				<TableHead>Year</TableHead>
				<TableHead>Plate #</TableHead>
				<TableHead>Daily Rate</TableHead>
				<TableHead>Status</TableHead>
			</TableRow>
		</TableHeader>
		<TableBody>
			{#each vehicles as vehicle (vehicle.id)}
				<TableRow>
					<TableCell>{vehicle.brand}</TableCell>
					<TableCell>{vehicle.model}</TableCell>
					<TableCell>{vehicle.year}</TableCell>
					<TableCell>{vehicle.plateNumber}</TableCell>
					<TableCell>{vehicle.dailyRate}</TableCell>
					<TableCell>{vehicle.status}</TableCell>
				</TableRow>
			{:else}
				<TableRow>
					<TableCell colspan={6} class="text-center">No Data!</TableCell>
				</TableRow>
			{/each}
		</TableBody>
	</Table>
</section>

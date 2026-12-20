<script lang="ts">
	import { Table, TableRow } from '#lib/components/ui/table/index.ts';
	import TableHead from '#lib/components/ui/table/table-head.svelte';
	import TableHeader from '#lib/components/ui/table/table-header.svelte';
	import type { PageProps } from './$types';

	const { data }: PageProps = $props();
</script>

<section>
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
	</Table>
</section>

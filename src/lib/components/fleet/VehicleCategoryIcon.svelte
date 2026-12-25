<script lang="ts">
	import { VehicleCategory } from '#lib/const/enum.ts';

	let { category, className = '' }: { category: VehicleCategory; className?: string } = $props();
</script>

{#if category === VehicleCategory.PICKUP}
	<svg class={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
		<path
			stroke-linecap="round"
			stroke-linejoin="round"
			d="M2 15h1.5m17 0H22M3.5 15l1.2-5h5.8l2 5m0-5h4.5l1.5 3.5h2.5v1.5M6.5 17a2 2 0 100-4 2 2 0 000 4zm11 0a2 2 0 100-4 2 2 0 000 4z"
		/>
	</svg>
{:else if category === VehicleCategory.VAN}
	<svg class={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
		<path
			stroke-linecap="round"
			stroke-linejoin="round"
			d="M3 14.5V8a2 2 0 012-2h10.5l4.5 5v3.5a1 1 0 01-1 1h-1m-12 0H4a1 1 0 01-1-1zm5 2.5a2 2 0 100-4 2 2 0 000 4zm9 0a2 2 0 100-4 2 2 0 000 4z"
		/>
	</svg>
{:else}
	<svg class={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
		<path
			stroke-linecap="round"
			stroke-linejoin="round"
			d="M3 14.5h1.5m15 0H21m-1.5 0l-1.3-3.2a2 2 0 00-1.8-1.3H14l-1.6-2.4A2 2 0 0010.7 7H7.5a2 2 0 00-1.8 1.2L4.2 11.5 3 12.5v2m4 2.5a2 2 0 100-4 2 2 0 000 4zm10 0a2 2 0 100-4 2 2 0 000 4z"
		/>
	</svg>
{/if}

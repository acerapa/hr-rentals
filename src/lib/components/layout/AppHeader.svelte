<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { fleetUi } from '#lib/hooks/fleet-ui.svelte.ts';
	import { theme } from '#lib/hooks/theme.svelte.ts';
	import ListIcon from 'phosphor-svelte/lib/ListIcon';
	import MagnifyingGlassIcon from 'phosphor-svelte/lib/MagnifyingGlassIcon';
	import MoonIcon from 'phosphor-svelte/lib/MoonIcon';
	import PlusIcon from 'phosphor-svelte/lib/PlusIcon';
	import SunIcon from 'phosphor-svelte/lib/SunIcon';
	import XIcon from 'phosphor-svelte/lib/XIcon';

	let { onMenuClick }: { onMenuClick: () => void } = $props();

	const isFleetPage = $derived(page.url.pathname === '/');

	async function handleSearchInput() {
		if (fleetUi.search && !isFleetPage) {
			await goto(resolve('/'));
		}
	}

	async function handleAddVehicle() {
		if (!isFleetPage) {
			await goto(resolve('/'));
		}
		fleetUi.openAddVehicle();
	}
</script>

<header
	class="sticky top-0 z-20 flex h-12 items-center justify-between gap-3 border-b bg-background/90 px-3 backdrop-blur-md sm:px-5"
>
	<div class="flex max-w-md flex-1 items-center gap-2">
		<button
			type="button"
			class="flex h-8 w-8 items-center justify-center rounded-sm border text-muted-foreground hover:bg-accent hover:text-foreground lg:hidden"
			aria-label="Open menu"
			onclick={onMenuClick}
		>
			<ListIcon class="h-4 w-4" />
		</button>

		<div class="relative flex-1">
			<MagnifyingGlassIcon
				class="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
			/>
			<input
				type="text"
				placeholder="Search plate, make, model, VIN..."
				bind:value={fleetUi.search}
				oninput={handleSearchInput}
				class="h-8 w-full rounded-sm border border-input bg-background pr-7 pl-8 text-xs text-foreground transition-shadow placeholder:text-muted-foreground focus:shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--ring)] focus:outline-none"
			/>
			{#if fleetUi.search}
				<button
					type="button"
					class="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
					aria-label="Clear search"
					onclick={() => fleetUi.clearSearch()}
				>
					<XIcon class="h-3.5 w-3.5" />
				</button>
			{/if}
		</div>
	</div>

	<div class="flex shrink-0 items-center gap-2">
		<button
			type="button"
			class="flex h-8 w-8 items-center justify-center rounded-sm border bg-background text-foreground hover:bg-accent lg:hidden"
			aria-label="Toggle theme"
			onclick={() => theme.toggle()}
		>
			{#if theme.isDark}
				<SunIcon class="h-3.5 w-3.5" />
			{:else}
				<MoonIcon class="h-3.5 w-3.5" />
			{/if}
		</button>

		<button
			type="button"
			class="inline-flex h-8 items-center gap-1.5 rounded-sm bg-primary px-3 text-xs font-medium text-primary-foreground shadow-xs transition-opacity hover:opacity-90 active:opacity-95"
			onclick={handleAddVehicle}
		>
			<PlusIcon class="h-3.5 w-3.5" />
			<span class="hidden sm:inline">Add Vehicle</span>
			<span class="sm:hidden">Add</span>
		</button>
	</div>
</header>

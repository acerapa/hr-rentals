<script lang="ts">
	import { onMount } from 'svelte';
	import AppHeader from '#lib/components/layout/AppHeader.svelte';
	import AppSidebar from '#lib/components/layout/AppSidebar.svelte';
	import Toast from '#lib/components/common/Toast.svelte';
	import { theme } from '#lib/hooks/theme.svelte.ts';
	import favicon from '#lib/assets/favicon.svg';
	import './layout.css';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();

	let sidebarOpen = $state(false);

	onMount(() => theme.init());

	function handleGlobalKeydown(event: KeyboardEvent) {
		if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'd') {
			event.preventDefault();
			theme.toggle();
		}
	}

	function closeSidebar() {
		sidebarOpen = false;
	}
</script>

<svelte:window onkeydown={handleGlobalKeydown} />

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div
	class="relative flex min-h-screen w-full overflow-x-hidden bg-background text-foreground antialiased"
>
	{#if sidebarOpen}
		<div
			class="fixed inset-0 z-30 bg-black/40 backdrop-blur-[1px] lg:hidden"
			aria-hidden="true"
			onclick={closeSidebar}
		></div>
	{/if}

	<AppSidebar fleetCount={data.fleetCount} open={sidebarOpen} onClose={closeSidebar} />

	<div class="flex min-w-0 flex-1 flex-col lg:pl-[224px]">
		<AppHeader onMenuClick={() => (sidebarOpen = true)} />
		<main class="mx-auto w-full max-w-7xl flex-1 px-3 py-4 sm:px-5">
			{@render children()}
		</main>
	</div>
</div>

<Toast />

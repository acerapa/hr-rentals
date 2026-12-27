<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import type { Path } from '$app/types';
	import { theme } from '#lib/hooks/theme.svelte.ts';
	import CalendarCheckIcon from 'phosphor-svelte/lib/CalendarCheckIcon';
	import CalendarIcon from 'phosphor-svelte/lib/CalendarIcon';
	import CarIcon from 'phosphor-svelte/lib/CarIcon';
	import GearIcon from 'phosphor-svelte/lib/GearIcon';
	import MoonIcon from 'phosphor-svelte/lib/MoonIcon';
	import SunIcon from 'phosphor-svelte/lib/SunIcon';
	import TruckIcon from 'phosphor-svelte/lib/TruckIcon';
	import UsersIcon from 'phosphor-svelte/lib/UsersIcon';
	import WrenchIcon from 'phosphor-svelte/lib/WrenchIcon';
	import XIcon from 'phosphor-svelte/lib/XIcon';
	import type { Component } from 'svelte';

	let {
		fleetCount,
		open,
		onClose
	}: {
		fleetCount: number;
		open: boolean;
		onClose: () => void;
	} = $props();

	type NavItem = {
		label: string;
		href: string;
		icon: Component;
		showBadge?: boolean;
	};

	const operationsItems: NavItem[] = [
		{ label: 'Fleet', href: '/', icon: CarIcon, showBadge: true },
		{ label: 'Bookings', href: '/bookings', icon: CalendarCheckIcon },
		{ label: 'Calendar', href: '/calendar', icon: CalendarIcon },
		{ label: 'Customers', href: '/customers', icon: UsersIcon },
		{ label: 'Maintenance', href: '/maintenance', icon: WrenchIcon }
	];

	const systemItems: NavItem[] = [{ label: 'Settings', href: '/settings', icon: GearIcon }];

	const currentPath = $derived(page.url.pathname);

	function isItemActive(href: string): boolean {
		if (href === '/') {
			return currentPath === href;
		}
		return currentPath === href || currentPath.startsWith(`${href}/`);
	}

	function itemClasses(item: NavItem): string {
		return isItemActive(item.href)
			? 'bg-sidebar-accent text-sidebar-accent-foreground'
			: 'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground';
	}

	function handleNavClick() {
		onClose();
	}
</script>

{#snippet navButton(item: NavItem)}
	<a
		href={resolve(item.href as Path)}
		onclick={handleNavClick}
		aria-current={isItemActive(item.href) ? 'page' : undefined}
		class="flex h-8 w-full items-center gap-2 rounded-sm px-2.5 text-xs font-medium transition-colors {itemClasses(
			item
		)}"
	>
		<item.icon class="h-3.5 w-3.5 shrink-0" />
		<span>{item.label}</span>
		{#if item.showBadge}
			<span
				class="ml-auto rounded border bg-background px-1.5 py-0.5 text-[10px] leading-none font-semibold text-foreground tabular-nums"
			>
				{fleetCount}
			</span>
		{/if}
	</a>
{/snippet}

<aside
	class="fixed inset-y-0 left-0 z-40 flex w-[224px] flex-col border-r border-sidebar bg-sidebar transition-transform duration-200 ease-out lg:translate-x-0"
	class:translate-x-0={open}
	class:-translate-x-full={!open}
>
	<div class="flex h-12 shrink-0 items-center justify-between border-b border-sidebar px-3.5">
		<div class="flex items-center gap-2">
			<div
				class="flex h-6 w-6 items-center justify-center rounded-sm bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
			>
				<TruckIcon class="h-3.5 w-3.5" />
			</div>
			<span class="font-heading text-sm font-bold tracking-tight text-sidebar-foreground">
				FleetOps
			</span>
			<span
				class="rounded bg-muted px-1.5 py-0.5 text-[10px] leading-none font-medium text-muted-foreground"
			>
				Mira
			</span>
		</div>
		<button
			type="button"
			class="rounded-sm p-1 text-muted-foreground hover:bg-sidebar-accent hover:text-foreground lg:hidden"
			aria-label="Close sidebar"
			onclick={onClose}
		>
			<XIcon class="h-4 w-4" />
		</button>
	</div>

	<nav class="flex-1 space-y-0.5 overflow-y-auto px-2 py-2.5" aria-label="Sidebar Navigation">
		<p class="px-2 pb-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
			Operations
		</p>
		{#each operationsItems as item (item.href)}
			{@render navButton(item)}
		{/each}

		<div class="mt-2 border-t border-sidebar pt-3">
			<p class="px-2 pb-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
				System
			</p>
			{#each systemItems as item (item.href)}
				{@render navButton(item)}
			{/each}
		</div>
	</nav>

	<div class="space-y-1.5 border-t border-sidebar p-2">
		<button
			type="button"
			class="flex h-8 w-full items-center justify-between rounded-sm border bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
			onclick={() => theme.toggle()}
		>
			<span class="flex items-center gap-2">
				{#if theme.isDark}
					<SunIcon class="h-3.5 w-3.5" />
				{:else}
					<MoonIcon class="h-3.5 w-3.5" />
				{/if}
				<span>{theme.isDark ? 'Light mode' : 'Dark mode'}</span>
			</span>
			<span class="font-mono text-[10px] text-muted-foreground">⌘D</span>
		</button>
	</div>
</aside>

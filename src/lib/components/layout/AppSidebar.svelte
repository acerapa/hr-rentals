<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import type { Path } from '$app/types';
	import {
		Sidebar,
		SidebarContent,
		SidebarFooter,
		SidebarGroup,
		SidebarGroupContent,
		SidebarGroupLabel,
		SidebarHeader,
		SidebarMenu,
		SidebarMenuButton,
		SidebarMenuItem,
		SidebarSeparator
	} from '#lib/components/ui/sidebar/index.ts';
	import CarIcon from 'phosphor-svelte/lib/CarIcon';
	import HouseIcon from 'phosphor-svelte/lib/HouseIcon';
	import TruckIcon from 'phosphor-svelte/lib/TruckIcon';
	import type { Component } from 'svelte';

	type NavItem = {
		label: string;
		href: string;
		icon: Component;
	};

	const navItems: NavItem[] = [
		{ label: 'Dashboard', href: '/', icon: HouseIcon },
		{ label: 'Vehicles', href: '/vehicles', icon: CarIcon }
	];

	const currentPath = $derived(page.url.pathname);

	function isNavItemActive(href: string): boolean {
		if (href === '/') {
			return currentPath === href;
		}
		return currentPath === href || currentPath.startsWith(`${href}/`);
	}
</script>

<Sidebar collapsible="icon">
	<SidebarHeader>
		<a
			href={resolve('/')}
			class="flex h-8 items-center gap-2 overflow-hidden rounded-md px-2 font-heading text-sm font-semibold transition-colors hover:bg-sidebar-accent"
		>
			<TruckIcon class="size-5 shrink-0" />
			<span class="truncate group-data-[collapsible=icon]:hidden">HR Rentals</span>
		</a>
	</SidebarHeader>
	<SidebarSeparator />
	<SidebarContent>
		<SidebarGroup>
			<SidebarGroupLabel>Manage</SidebarGroupLabel>
			<SidebarGroupContent>
				<SidebarMenu>
					{#each navItems as item (item.href)}
						<SidebarMenuItem>
							<SidebarMenuButton isActive={isNavItemActive(item.href)} tooltipContent={item.label}>
								{#snippet child({ props })}
									<a
										href={resolve(item.href as Path)}
										aria-current={isNavItemActive(item.href) ? 'page' : undefined}
										{...props}
									>
										<item.icon />
										<span class="group-data-[collapsible=icon]:hidden">{item.label}</span>
									</a>
								{/snippet}
							</SidebarMenuButton>
						</SidebarMenuItem>
					{/each}
				</SidebarMenu>
			</SidebarGroupContent>
		</SidebarGroup>
	</SidebarContent>
	<SidebarFooter>
		<p class="px-2 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
			HR Rentals &middot; v0.0.1
		</p>
	</SidebarFooter>
</Sidebar>

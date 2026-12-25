<script lang="ts">
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Separator } from '#lib/components/ui/separator/index.ts';
	import { SidebarTrigger } from '#lib/components/ui/sidebar/index.ts';
	import { getLocale, locales, setLocale } from '#lib/paraglide/runtime.js';

	const pageLabels: Record<string, string> = {
		'/': 'Dashboard',
		'/vehicles': 'Vehicles',
		'/vehicles/form': 'Add Vehicle'
	};

	const currentPath = $derived(page.url.pathname);
	const currentLabel = $derived(pageLabels[currentPath] ?? labelFromPath(currentPath));
	const activeLocale = $derived(getLocale());

	function labelFromPath(path: string): string {
		const segment = path.split('/').filter(Boolean).at(-1) ?? '';
		return segment ? segment.charAt(0).toUpperCase() + segment.slice(1) : 'Dashboard';
	}
</script>

<header
	class="sticky top-0 z-10 flex h-12 shrink-0 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60 lg:px-6"
>
	<SidebarTrigger class="-ms-1" />
	<Separator orientation="vertical" class="mx-1 data-vertical:h-4 data-vertical:self-auto" />
	<p class="truncate text-sm font-medium">{currentLabel}</p>
	<div class="ms-auto flex items-center gap-1">
		{#each locales as locale (locale)}
			<Button
				variant={activeLocale === locale ? 'secondary' : 'ghost'}
				size="sm"
				onclick={() => setLocale(locale)}
			>
				{locale.toUpperCase()}
			</Button>
		{/each}
	</div>
</header>

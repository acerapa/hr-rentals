<script lang="ts">
	import { toast } from '#lib/hooks/toast.svelte.ts';
</script>

{#if toast.isVisible}
	<div
		class="fixed right-4 bottom-4 z-50 flex items-center gap-2 rounded-sm bg-foreground px-3 py-2 text-xs font-medium text-background shadow-lg"
		role="status"
	>
		<span class="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
		<span>{toast.message}</span>
	</div>
{/if}

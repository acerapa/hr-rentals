<script lang="ts">
	import { resolve } from '$app/paths';

	let {
		title,
		description = 'Ready to connect once your Fleet Management workflow is live.'
	}: {
		title: string;
		description?: string;
	} = $props();
</script>

<section class="mt-2 rounded-md border bg-card p-12 text-center">
	<h2 class="font-heading text-base font-semibold text-card-foreground">{title}</h2>
	<p class="mx-auto mt-1.5 max-w-sm text-xs text-muted-foreground">{description}</p>
	<a
		href={resolve('/')}
		class="mt-5 inline-flex h-8 items-center rounded-sm bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
	>
		Back to Fleet
	</a>
</section>

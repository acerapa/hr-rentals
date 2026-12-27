import { deserialize } from '$app/forms';
import { invalidateAll } from '$app/navigation';
import { toast } from '#lib/hooks/toast.svelte.ts';

type ActionFailure = { message?: string };

// Posts a form to a SvelteKit action URL, surfaces the server's failure
// message as a toast, and refreshes page data on success.
export async function postFormAction(actionUrl: string, formData: FormData): Promise<boolean> {
	const response = await fetch(actionUrl, { method: 'POST', body: formData });
	const result = deserialize(await response.text());
	if (result.type === 'failure') {
		const failure = result.data as ActionFailure | null;
		toast.show(failure?.message ?? 'Something went wrong');
		return false;
	}
	await invalidateAll();
	return true;
}

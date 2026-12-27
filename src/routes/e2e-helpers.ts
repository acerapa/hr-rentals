import { expect, type Locator, type Page } from '@playwright/test';

/**
 * SvelteKit attaches event handlers during hydration, which happens after the
 * load event. A Playwright click that lands before hydration is a silent no-op:
 * the SSR'd button looks actionable but has no handler yet. Under parallel test
 * load this race shows up as "waiting for <dialog>" timeouts on the first
 * interaction after a `goto`.
 *
 * This helper makes that first interaction deterministic: click, then wait for
 * the expected UI (dialog/drawer). If it never appears, the click was a
 * pre-hydration no-op — try again. Only the first interaction after a
 * navigation needs this; later interactions run on an already-hydrated page.
 */
export async function clickUntil(page: Page, trigger: Locator, expected: Locator): Promise<void> {
	for (let attempt = 0; attempt < 5; attempt++) {
		// A click may be a no-op (pre-hydration) or land on an already-open
		// overlay (intercepted) — either way the visibility wait decides.
		await trigger.click({ timeout: 2000 }).catch(() => {});
		const opened = await expected
			.waitFor({ state: 'visible', timeout: 2000 })
			.then(() => true)
			.catch(() => false);
		if (opened) return;
	}
	// Surfaces the real error if the UI truly never appears.
	await expect(expected).toBeVisible();
}

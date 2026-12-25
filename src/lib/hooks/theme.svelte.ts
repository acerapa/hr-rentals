import { browser } from '$app/env';

const THEME_STORAGE_KEY = 'fleetops-theme';

class ThemeController {
	isDark = $state(false);

	init() {
		if (!browser) return;
		this.isDark = localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
		this.applyClass();
	}

	toggle() {
		this.isDark = !this.isDark;
		if (browser) {
			localStorage.setItem(THEME_STORAGE_KEY, this.isDark ? 'dark' : 'light');
			this.applyClass();
		}
	}

	private applyClass() {
		document.documentElement.classList.toggle('dark', this.isDark);
	}
}

export const theme = new ThemeController();

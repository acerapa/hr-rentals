const TOAST_VISIBLE_MS = 2400;

class ToastController {
	message = $state('');
	isVisible = $state(false);
	hideTimer: ReturnType<typeof setTimeout> | undefined;

	show(message: string) {
		this.message = message;
		this.isVisible = true;
		clearTimeout(this.hideTimer);
		this.hideTimer = setTimeout(() => (this.isVisible = false), TOAST_VISIBLE_MS);
	}
}

export const toast = new ToastController();

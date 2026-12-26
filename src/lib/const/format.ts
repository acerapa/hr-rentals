export function formatPeso(amount: number): string {
	return `₱${amount.toLocaleString('en-PH')}`;
}

export function toLabel(value: string): string {
	const humanized = value.replaceAll('_', ' ');
	return humanized.charAt(0).toUpperCase() + humanized.slice(1);
}

export function formatDate(isoDate: string): string {
	return new Date(`${isoDate}T00:00:00`).toLocaleDateString('en-PH', {
		month: 'short',
		day: 'numeric',
		year: 'numeric'
	});
}

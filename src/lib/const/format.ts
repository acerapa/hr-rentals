export function formatPeso(amount: number): string {
	return `₱${amount.toLocaleString('en-PH')}`;
}

export function toLabel(value: string): string {
	return value.charAt(0).toUpperCase() + value.slice(1);
}
